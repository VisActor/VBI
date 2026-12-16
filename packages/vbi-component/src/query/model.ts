import type { VBIChartCalculation, VBIDimension, VBIHavingGroup, VBIMeasure, VBIWhereGroup } from '@visactor/vbi'

import type { ChartType } from '../render/catalog'
import type { SourceField, SourceRows } from './sourceFields'
import { sourceValue } from './sourceFields'

export type {
  VBICalculation,
  VBIChartCalculation,
  VBIDimension,
  VBIHavingFilter,
  VBIHavingGroup,
  VBIMeasure,
  VBIMeasureFormat,
  VBIWhereFilter,
  VBIWhereGroup,
} from '@visactor/vbi'

export { inferFields, schemaToSourceFields } from './sourceFields'
export type { SourceField, SourceRows } from './sourceFields'

export const DEFAULT_CHART_ROWS = 1000
export const MAX_CHART_ROWS = 100_000

export function chartRowLimit(limit = MAX_CHART_ROWS) {
  return Math.min(limit, MAX_CHART_ROWS)
}

export function editedChartRowLimit(value: number | undefined, previous: number) {
  if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
    return previous
  }
  return chartRowLimit(value)
}

export interface QueryConfig {
  chartType: ChartType
  dimensions: VBIDimension[]
  measures: VBIMeasure[]
  calculations: VBIChartCalculation[]
  whereFilter: VBIWhereGroup
  havingFilter: VBIHavingGroup
  queryMode: 'aggregate' | 'detail'
  limit?: number
}

export function chartBindings(config: QueryConfig) {
  return [...config.dimensions, ...config.measures, ...config.calculations]
}

export function allowsDetailRows(config: QueryConfig) {
  return config.havingFilter.conditions.length === 0
}

export function setDetailRows(config: QueryConfig, enabled: boolean): QueryConfig {
  if (enabled && !allowsDetailRows(config)) {
    return config
  }
  return { ...config, queryMode: enabled ? 'detail' : 'aggregate' }
}

export function hasUniqueBindingIds(config: QueryConfig) {
  const bindings = chartBindings(config)
  return new Set(bindings.map(({ id }) => id)).size === bindings.length
}

export function pickChartConfig(config: Partial<QueryConfig>): QueryConfig {
  return {
    chartType: (config.chartType ?? 'table') as ChartType,
    queryMode: config.queryMode ?? 'aggregate',
    dimensions: config.dimensions ?? [],
    measures: config.measures ?? [],
    calculations: config.calculations ?? [],
    whereFilter: config.whereFilter ?? { id: 'where', op: 'and', conditions: [] },
    havingFilter: config.havingFilter ?? { id: 'having', op: 'and', conditions: [] },
    limit: chartRowLimit(config.limit ?? DEFAULT_CHART_ROWS),
  }
}

export function dateGrain(field: SourceField): VBIDimension['aggregate'] {
  if (field.type === 'date' || field.type === 'datetime') {
    return { func: 'toDay' }
  }
}

function previewCategory(fields: SourceField[], rows: SourceRows) {
  const categories = fields.filter((field) => field.type !== 'number')
  if (categories.length < 2 || rows.length < 2) {
    return categories[0]
  }
  const sample = rows.slice(0, 256)
  let firstVarying: SourceField | undefined
  for (const [index, field] of fields.entries()) {
    if (field.type === 'number') {
      continue
    }
    const values = new Set<string | number>()
    let filled = 0
    for (const row of sample) {
      const value = sourceValue(field.type, row[index])
      if (value == null || value === '') {
        continue
      }
      values.add(value)
      if (values.size > 12) {
        break
      }
      filled++
    }
    if (values.size > 1 && values.size <= 12) {
      if (values.size < filled) {
        return field
      }
      firstVarying ??= field
    }
  }
  return firstVarying ?? categories[0]
}

export function initialConfig(fields: SourceField[], rows: SourceRows = [], limit = DEFAULT_CHART_ROWS): QueryConfig {
  const category = previewCategory(fields, rows)
  const value = fields.find((field) => field.type === 'number')
  const empty: QueryConfig = {
    chartType: 'table',
    limit,
    dimensions: [],
    measures: [],
    whereFilter: { id: 'where', op: 'and', conditions: [] },
    havingFilter: { id: 'having', op: 'and', conditions: [] },
    calculations: [],
    queryMode: 'detail',
  }

  if (category && value) {
    const grain = dateGrain(category)
    return {
      ...empty,
      chartType: 'column',
      queryMode: 'aggregate',
      dimensions: [
        {
          id: 'd0',
          field: category.id,
          alias: category.name,
          encoding: 'xAxis',
          ...(grain ? { aggregate: grain } : {}),
        },
      ],
      measures: [
        {
          id: 'm0',
          field: value.id,
          alias: value.name,
          encoding: 'yAxis',
          aggregate: { func: 'sum' },
        },
      ],
    }
  }
  for (const field of fields) {
    if (field.type === 'number') {
      empty.measures.push({
        id: 'm' + empty.measures.length,
        field: field.id,
        alias: field.name,
        encoding: 'column',
        aggregate: { func: 'sum' },
      })
    } else {
      empty.dimensions.push({
        id: 'd' + empty.dimensions.length,
        field: field.id,
        alias: field.name,
        encoding: 'column',
      })
    }
  }
  return empty
}
