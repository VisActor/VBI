import type { VBIChartBuilder } from '@visactor/vbi'
import type { Locale } from '@visactor/vseed'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type * as EngineModule from '../query/engine'
import { createFilterValueSearcher } from '../query/filterValues'
import { createLruCache, type LruCache } from '../query/lruCache'
import type { QueryConfig, SourceField, SourceRows } from '../query/model'
import type { QueryOutput, SearchFilterValues, VisualQueryResult } from '../query/protocol'

type QueryDataset = Awaited<ReturnType<typeof EngineModule.openEngine>>

const MAX_OUTPUT_CACHE = 24
const sourceOutputCache = new WeakMap<object, LruCache<QueryOutput>>()

function getSourceCache(source: object): LruCache<QueryOutput> {
  let cache = sourceOutputCache.get(source)
  if (!cache) {
    cache = createLruCache<QueryOutput>(MAX_OUTPUT_CACHE)
    sourceOutputCache.set(source, cache)
  }
  return cache
}

let engineModulePromise: Promise<typeof EngineModule> | null = null
function loadEngineModule() {
  if (!engineModulePromise) {
    engineModulePromise = import('../query/engine')
  }
  return engineModulePromise
}

export function useVisualQuery(
  fields: SourceField[],
  rows: SourceRows | undefined,
  config: QueryConfig,
  theme: 'light' | 'dark',
  locale: Locale,
  externalBuilder?: VBIChartBuilder,
  source?: { error?: Error; retry: () => void },
): VisualQueryResult {
  const [retryId, setRetryId] = useState(0)
  const readyRows = externalBuilder ? undefined : source?.error ? undefined : rows

  const input = useMemo(
    () => (!externalBuilder && readyRows ? { fields, rows: readyRows, attempt: retryId } : undefined),
    [externalBuilder, fields, readyRows, retryId],
  )
  const [opened, setOpened] = useState<{
    input: NonNullable<typeof input>
    dataset?: QueryDataset
    error?: Error
  }>()

  useEffect(() => {
    if (!input) {
      return
    }
    const controller = new AbortController()
    let dataset: QueryDataset | undefined
    void loadEngineModule()
      .then(({ openEngine }) => openEngine(input.fields, input.rows, controller.signal))
      .then((ready) => {
        dataset = ready
        if (controller.signal.aborted) {
          void ready.close()
        } else {
          setOpened({ input, dataset })
        }
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) {
          setOpened({ input, error })
        }
      })
    return () => {
      controller.abort()
      void dataset?.close()
    }
  }, [input])

  const current = opened?.input === input ? opened : undefined
  const dataset = current?.dataset
  const scopeRef = useRef({ dimensions: config.dimensions, whereFilter: config.whereFilter })
  scopeRef.current = { dimensions: config.dimensions, whereFilter: config.whereFilter }
  // Theme and locale are applied locally in render/spec.ts, so toggling them never re-queries VQuery
  const renderOptsRef = useRef({ theme, locale })
  renderOptsRef.current = { theme, locale }

  const builderFilterSearcher = useMemo(() => {
    if (!externalBuilder || !fields.length) {
      return undefined
    }
    return createFilterValueSearcher(fields, {
      get datasetId() {
        return externalBuilder.build().connectorId
      },
      query: async (queryDSL, options) =>
        externalBuilder.adapters.query({
          dsl: externalBuilder.dsl,
          vbiDSL: externalBuilder.build(),
          builder: externalBuilder,
          queryDSL,
          options: options ?? {},
        }),
    })
  }, [externalBuilder, fields])

  const searchFilterValues = useCallback<SearchFilterValues>(
    async (request, signal) => {
      const scope = scopeRef.current
      const scopedRequest = request.aggregate && !request.scope ? { ...request, scope } : request
      if (builderFilterSearcher) {
        return builderFilterSearcher.search(scopedRequest, signal)
      }
      if (!dataset) {
        throw new Error('Query dataset has not loaded')
      }
      return dataset.searchFilterValues(scopedRequest, signal)
    },
    [builderFilterSearcher, dataset],
  )

  const hasFields = Boolean(config.dimensions.length || config.measures.length || config.calculations.length)

  const builderRequest = useMemo(
    () =>
      externalBuilder ? { kind: 'builder' as const, builder: externalBuilder, config, attempt: retryId } : undefined,
    [externalBuilder, config, retryId],
  )
  const localRequest = useMemo(
    () => (!externalBuilder && dataset ? { kind: 'local' as const, dataset, config, attempt: retryId } : undefined),
    [externalBuilder, dataset, config, retryId],
  )
  const request = builderRequest ?? localRequest
  const activeSource = externalBuilder ?? dataset
  const configKey = useMemo(() => (hasFields ? JSON.stringify(config) : undefined), [config, hasFields])

  // Synchronous LRU cache lookup across BOTH local datasets and external VBIChartBuilders
  // (skipped when retryId > 0 for the current request so manual retry always re-fetches fresh data)
  const retrySkipRef = useRef<{ source: typeof activeSource; key: string | undefined; retryId: number } | undefined>(
    undefined,
  )
  const bypassedForRetry =
    retryId > 0 &&
    retrySkipRef.current?.source === activeSource &&
    retrySkipRef.current?.key === configKey &&
    retrySkipRef.current?.retryId === retryId
  const cachedOutput =
    activeSource && configKey && !bypassedForRetry ? getSourceCache(activeSource).get(configKey) : undefined

  const [result, setResult] = useState<{
    source: typeof activeSource
    request: NonNullable<typeof request>
    output?: QueryOutput
    error?: Error
  }>()

  useEffect(() => {
    if (!request || !hasFields || !activeSource || !configKey || cachedOutput) {
      return
    }
    const controller = new AbortController()
    const { theme: currentTheme, locale: currentLocale } = renderOptsRef.current
    const run =
      request.kind === 'builder'
        ? request.builder.buildVSeed({ signal: controller.signal }).then((seed) => ({ seed }))
        : request.dataset.query(request.config, {
            theme: currentTheme,
            locale: currentLocale,
            signal: controller.signal,
          })

    void run
      .then((output) => {
        if (!controller.signal.aborted) {
          getSourceCache(activeSource).set(configKey, output)
          if (retrySkipRef.current?.retryId === retryId) {
            retrySkipRef.current = undefined
          }
          setResult({ source: activeSource, request, output })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            source: activeSource,
            request,
            error: error instanceof Error ? error : new Error(String(error)),
            output: previous && previous.source === activeSource ? previous.output : undefined,
          }))
        }
      })
    return () => controller.abort()
  }, [request, hasFields, activeSource, configKey, cachedOutput, retryId])

  const sourceRetry = source?.retry
  const sourceError = source?.error
  const retry = useCallback(() => {
    if (sourceError && sourceRetry) {
      sourceRetry()
    } else {
      setRetryId((id) => {
        const nextId = id + 1
        if (activeSource && configKey) {
          getSourceCache(activeSource).delete(configKey)
          retrySkipRef.current = { source: activeSource, key: configKey, retryId: nextId }
        }
        return nextId
      })
    }
  }, [sourceError, sourceRetry, activeSource, configKey])

  const sameSourceResult = result && result.source === activeSource ? result : undefined
  const latest = sameSourceResult?.request === request ? sameSourceResult : undefined
  const output = cachedOutput ?? (latest && !('error' in latest) ? latest.output : undefined)
  const activeSearchFilterValues = builderFilterSearcher || dataset ? searchFilterValues : undefined
  const canvas = cachedOutput?.seed ?? sameSourceResult?.output?.seed
  const loadingRows = !externalBuilder && !readyRows && !sourceError
  const error = sourceError ?? current?.error ?? latest?.error

  return useMemo(
    () => ({
      output,
      searchFilterValues: activeSearchFilterValues,
      canvas,
      loadingRows,
      error,
      hasFields,
      retry,
    }),
    [output, activeSearchFilterValues, canvas, loadingRows, error, hasFields, retry],
  )
}
