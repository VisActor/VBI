import { createVBI, type VBIQueryResult } from '@visactor/vbi'
import { VQuery, VQueryError } from '@visactor/vquery'

import { lookupFilterValues } from './filterValues'
import { chartRowLimit, type QueryConfig, type SourceField, type SourceRows } from './model'
import type { FilterValueRequest, QueryOptions, QueryOutput } from './protocol'
import { sourceValue } from './sourceFields'

const table = 'chart_editor_data'

function normalizeRowTuples(fields: SourceField[], rows: SourceRows) {
  const limited = rows.slice(0, chartRowLimit(rows.length))
  const dateIndices = fields.flatMap(({ type }, index) => (type === 'date' || type === 'datetime' ? [index] : []))
  if (!dateIndices.length) {
    return limited
  }
  return limited.map((row) =>
    dateIndices.some((index) => row[index] != null && sourceValue('date', row[index]) === null)
      ? row.map((cell, index) => (dateIndices.includes(index) ? sourceValue('date', cell) : cell))
      : row,
  )
}

export async function openEngine(fields: SourceField[], rows: SourceRows, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const rawDataset = normalizeRowTuples(fields, rows)
  const columns = fields.map(({ id, type }) => ({ name: id, type }))
  const engine = new VQuery()
  try {
    await engine.createDataset(table, columns)
    signal?.throwIfAborted()
    const dataset = await engine.connectDataset(table, columns, { type: 'rows', rawDataset }, { signal })
    signal?.throwIfAborted()
    let cached: { key: string; result: VBIQueryResult } | undefined
    const vbi = createVBI()
    const builder = vbi.chart.create(vbi.chart.createEmpty(table), {
      adapters: {
        query: async ({ queryDSL, options: queryOptions }) => {
          const key = JSON.stringify(queryDSL)
          if (!cached || cached.key !== key) {
            const { dataset: records } = await dataset.query(queryDSL, {
              signal: queryOptions?.signal,
            })
            cached = {
              key,
              result: { dataset: records },
            }
          }
          return cached.result
        },
      },
    })
    return {
      close: () => {
        builder.doc.destroy()
        return engine.close()
      },
      async searchFilterValues(request: FilterValueRequest, requestSignal?: AbortSignal) {
        const field = fields.find((item) => item.id === request.fieldId)
        if (!field) {
          throw new Error('Unknown filter field: ' + request.fieldId)
        }
        return lookupFilterValues(dataset, field, request, requestSignal)
      },
      async query(config: QueryConfig, options: QueryOptions): Promise<QueryOutput> {
        builder.replaceDSL({
          ...config,
          limit: chartRowLimit(config.limit),
          uuid: 'chart-editor',
          connectorId: table,
          version: 0,
          theme: options.theme,
          locale: options.locale,
        })
        builder.undoManager.clear()
        try {
          const seed = await builder.buildVSeed({ signal: options.signal })
          return { seed }
        } catch (error) {
          if (error instanceof VQueryError && error.column) {
            const field = fields.find((item) => item.id === error.column)
            if (field && field.name !== field.id) {
              throw new Error(error.message + ' (' + field.name + ')', {
                cause: error,
              })
            }
          }
          throw error
        }
      },
    }
  } catch (error) {
    await engine.close()
    throw error
  }
}
