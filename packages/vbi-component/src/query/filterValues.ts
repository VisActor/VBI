import { buildQueryDSL, createEmptyQuery, zVBIQueryDSL } from '@visactor/vbi'
import type { Dataset, VQueryDSL } from '@visactor/vquery'

import type { SourceField } from './model'
import type { FilterValue, FilterValueRequest } from './protocol'

const limit = 30
const valueKey = 'filter_value'

function buildDomain(connectorId: string, field: SourceField, { aggregate, scope }: FilterValueRequest): VQueryDSL {
  const dsl = createEmptyQuery(connectorId)
  if (aggregate) {
    if (!scope) {
      throw new Error('Aggregate filter values require the current grouping')
    }
    dsl.dimensions = scope.dimensions.map((dimension, index) => ({
      id: 'filter_group_' + index,
      field: dimension.field,
      alias: dimension.alias,
      ...(dimension.aggregate ? { aggregate: dimension.aggregate } : {}),
    }))
    dsl.whereFilter = scope.whereFilter
    dsl.measures = [{ id: valueKey, alias: field.name, field: field.id, aggregate }]
  } else {
    dsl.dimensions = [
      {
        id: valueKey,
        alias: field.name,
        field: field.id,
        sort: { order: 'asc' },
      },
    ]
  }
  const query = buildQueryDSL(zVBIQueryDSL.parse(dsl))
  if (!aggregate) {
    return query
  }
  delete query.limit
  delete query.orderBy
  return {
    from: query,
    select: [valueKey],
    groupBy: [valueKey],
    orderBy: [{ field: valueKey, order: 'asc' }],
  }
}

export async function lookupFilterValues(
  dataset: Dataset,
  field: SourceField,
  request: FilterValueRequest,
  signal?: AbortSignal,
): Promise<FilterValue[]> {
  signal?.throwIfAborted()
  const query = buildDomain(dataset.datasetId, field, request)
  const key = request.aggregate ? valueKey : field.id
  const textValues = field.type === 'string' && (!request.aggregate || ['min', 'max'].includes(request.aggregate.func))
  const term = request.search.toLowerCase()
  const where: NonNullable<VQueryDSL['where']> = {
    op: 'and',
    conditions: [{ field: key, op: 'is not null' }],
  }
  if (textValues) {
    where.conditions.push({ field: key, op: '!=', value: '' })
  }
  if (term && textValues) {
    where.conditions.push({ field: key, op: 'icontains', value: term })
  }
  const domain = { ...query, where }
  if (!term) {
    domain.limit = limit
  } else {
    delete domain.limit
  }
  const { dataset: records } = await dataset.query(domain, { signal })
  const matches: FilterValue[] = []
  let nextYield = performance.now()
  for (let start = 0; start < records.length; start += 512) {
    if (records.length > 512 && performance.now() >= nextYield) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      nextYield = performance.now() + 8
    }
    signal?.throwIfAborted()
    const end = Math.min(records.length, start + 512)
    for (let i = start; i < end; i++) {
      const value: unknown = records[i][valueKey]
      if (typeof value !== 'number' && typeof value !== 'string') {
        continue
      }
      if (!term || String(value).toLowerCase().includes(term)) {
        matches.push(value)
        if (matches.length === limit) {
          return matches
        }
      }
    }
  }
  signal?.throwIfAborted()
  return matches
}
