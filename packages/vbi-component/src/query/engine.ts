import { createVBI, type VBIQueryResult } from '@visactor/vbi'
import { VQuery, VQueryError } from '@visactor/vquery'

import { createFilterValueSearcher } from './filterValues'
import { createLruCache } from './lruCache'
import { chartRowLimit, type QueryConfig, type SourceField, type SourceRows } from './model'
import type { QueryOptions, QueryOutput } from './protocol'
import { sourceValue } from './sourceFields'

const table = 'chart_editor_data'
const MAX_QUERY_CACHE = 24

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
    const fieldsById = new Map(fields.map((item) => [item.id, item]))
    const queryCache = createLruCache<VBIQueryResult>(MAX_QUERY_CACHE)
    const filterValues = createFilterValueSearcher(fields, dataset)
    const vbi = createVBI()
    const builder = vbi.chart.create(vbi.chart.createEmpty(table), {
      adapters: {
        query: async ({ queryDSL, options: queryOptions }) => {
          const key = JSON.stringify(queryDSL)
          const cached = queryCache.get(key)
          if (cached) {
            return cached
          }
          const { dataset: records } = await dataset.query(queryDSL, {
            signal: queryOptions?.signal,
          })
          const result: VBIQueryResult = { dataset: records }
          queryCache.set(key, result)
          return result
        },
      },
    })
    return {
      close: () => {
        queryCache.clear()
        filterValues.clear()
        builder.doc.destroy()
        return engine.close()
      },
      searchFilterValues: filterValues.search,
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
            const field = fieldsById.get(error.column)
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
