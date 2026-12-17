import { createVBI, type VBIQueryResult } from '@visactor/vbi'
import { VQuery, VQueryError } from '@visactor/vquery'

import { lookupFilterValues } from './filterValues'
import { createLruCache } from './lruCache'
import { chartRowLimit, type QueryConfig, type SourceField, type SourceRows } from './model'
import type { FilterValue, FilterValueRequest, QueryOptions, QueryOutput } from './protocol'
import { sourceValue } from './sourceFields'

const table = 'chart_editor_data'
let nextConnectorSeq = 0
const MAX_QUERY_CACHE = 24
const MAX_FILTER_VALUE_CACHE = 64

function awaitWithSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) {
    return promise
  }
  if (signal.aborted) {
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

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
    const filterValueCache = createLruCache<FilterValue[]>(MAX_FILTER_VALUE_CACHE)
    const inFlightFilterValues = new Map<string, Promise<FilterValue[]>>()
    const connectorId = `${table}_${++nextConnectorSeq}`
    const vbi = createVBI()
    vbi.connectors.register(connectorId, {
      discoverSchema: async () => columns,
      query: async ({ queryDSL, signal: querySignal }) => {
        const key = JSON.stringify(queryDSL)
        const cached = queryCache.get(key)
        if (cached) {
          return cached
        }
        const { dataset: records } = await dataset.query(queryDSL, {
          signal: querySignal,
        })
        const result: VBIQueryResult = { dataset: records }
        queryCache.set(key, result)
        return result
      },
    })
    const builder = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    return {
      close: () => {
        queryCache.clear()
        filterValueCache.clear()
        inFlightFilterValues.clear()
        builder.doc.destroy()
        vbi.connectors.unregister(connectorId)
        return engine.close()
      },
      async searchFilterValues(request: FilterValueRequest, requestSignal?: AbortSignal) {
        requestSignal?.throwIfAborted()
        const field = fieldsById.get(request.fieldId)
        if (!field) {
          throw new Error('Unknown filter field: ' + request.fieldId)
        }
        const cacheKey = JSON.stringify([
          request.fieldId,
          request.search,
          request.aggregate ?? null,
          request.aggregate ? (request.scope ?? null) : null,
        ])
        const cached = filterValueCache.get(cacheKey)
        if (cached) {
          return cached
        }
        let shared = inFlightFilterValues.get(cacheKey)
        if (!shared) {
          shared = lookupFilterValues(dataset, field, request)
            .then((values) => {
              filterValueCache.set(cacheKey, values)
              return values
            })
            .finally(() => {
              inFlightFilterValues.delete(cacheKey)
            })
          inFlightFilterValues.set(cacheKey, shared)
        }
        return awaitWithSignal(shared, requestSignal)
      },
      async query(config: QueryConfig, options: QueryOptions): Promise<QueryOutput> {
        builder.replaceDSL({
          ...config,
          limit: chartRowLimit(config.limit),
          uuid: 'chart-editor',
          connectorId,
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
