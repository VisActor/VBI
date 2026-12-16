import type { VBIChartBuilder } from '@visactor/vbi'
import type { Locale } from '@visactor/vseed'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { openEngine } from './query/engine'
import type { QueryConfig, SourceField, SourceRows } from './query/model'
import type { QueryOutput, SearchFilterValues, VisualQueryResult } from './query/protocol'

type QueryDataset = Awaited<ReturnType<typeof openEngine>>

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
    void openEngine(input.fields, input.rows, controller.signal)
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
  const { dimensions, whereFilter } = config

  const searchFilterValues = useCallback<SearchFilterValues>(
    async (request, signal) => {
      if (!dataset) {
        throw new Error('Query dataset has not loaded')
      }
      return dataset.searchFilterValues(
        request.aggregate && !request.scope ? { ...request, scope: { dimensions, whereFilter } } : request,
        signal,
      )
    },
    [dataset, dimensions, whereFilter],
  )

  const hasFields = Boolean(config.dimensions.length || config.measures.length || config.calculations.length)

  const builderRequest = useMemo(
    () =>
      externalBuilder ? { kind: 'builder' as const, builder: externalBuilder, config, attempt: retryId } : undefined,
    [externalBuilder, config, retryId],
  )
  const localRequest = useMemo(
    () =>
      !externalBuilder && dataset
        ? { kind: 'local' as const, dataset, config, theme, locale, attempt: retryId }
        : undefined,
    [externalBuilder, dataset, config, theme, locale, retryId],
  )
  const request = builderRequest ?? localRequest

  const [result, setResult] = useState<{
    request: NonNullable<typeof request>
    output?: QueryOutput
    error?: Error
  }>()

  useEffect(() => {
    if (!request || !hasFields) {
      return
    }
    const controller = new AbortController()
    const run =
      request.kind === 'builder'
        ? request.builder.buildVSeed({ signal: controller.signal }).then((seed) => ({ seed }))
        : request.dataset.query(request.config, {
            theme: request.theme,
            locale: request.locale,
            signal: controller.signal,
          })

    void run
      .then((output) => {
        if (!controller.signal.aborted) {
          setResult({ request, output })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            request,
            error: error instanceof Error ? error : new Error(String(error)),
            output: previous?.output,
          }))
        }
      })
    return () => controller.abort()
  }, [request, hasFields])

  const latest = result?.request === request ? result : undefined
  return {
    output: latest && !('error' in latest) ? latest.output : undefined,
    searchFilterValues: dataset ? searchFilterValues : undefined,
    canvas: result?.output?.seed,
    loadingRows: !externalBuilder && !readyRows && !source?.error,
    error: source?.error ?? current?.error ?? latest?.error,
    hasFields,
    retry: source?.error ? source.retry : () => setRetryId((id) => id + 1),
  }
}
