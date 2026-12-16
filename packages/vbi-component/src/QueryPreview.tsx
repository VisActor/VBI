import type { ReadChartPng } from './chartImage'
import { LoadingPlaceholder, NoSelection } from './components/ResultStates'
import { Button } from './components/ui/button'
import { useTranslation } from './i18n'
import type { VisualQueryResult } from './query/protocol'
import QueryCanvas from './render/QueryCanvas'

export function QueryPreview({
  query,
  theme,
  chartTheme,
  locale,
  onExportReady,
}: {
  query: VisualQueryResult
  theme: 'light' | 'dark'
  chartTheme?: string
  locale: string
  onExportReady?: (readPng: ReadChartPng | null) => void
}) {
  const { t } = useTranslation()
  const { output, canvas, error, hasFields, retry, loadingRows } = query
  const pending = !error && !output && (loadingRows || hasFields)
  return (
    <div className='relative h-full' aria-busy={pending}>
      {canvas?.dataset?.length ? (
        <div
          className={output && hasFields ? 'h-full' : 'invisible h-full'}
          aria-hidden={!output || !hasFields || undefined}
          inert={!output || !hasFields}
        >
          <QueryCanvas
            seed={canvas}
            theme={theme}
            chartTheme={chartTheme}
            locale={locale}
            onExportReady={onExportReady}
          />
        </div>
      ) : null}
      {error ? (
        <div role='alert' className='absolute inset-0 grid place-content-center gap-2 overflow-auto p-3 text-xs'>
          <span>{error.message}</span>
          <Button size='xs' variant='outline' onClick={retry}>
            {t('sql_vq_retry')}
          </Button>
        </div>
      ) : pending ? (
        <div role='status' className='absolute inset-0'>
          <LoadingPlaceholder message={t(loadingRows ? 'sql_vq_loading_rows' : 'sql_vq_preparing')} />
        </div>
      ) : !hasFields || !output?.seed.dataset?.length ? (
        <div className='absolute inset-0'>
          <NoSelection message={t(hasFields ? 'sql_vq_empty_result' : 'sql_vq_add_fields')} />
        </div>
      ) : null}
    </div>
  )
}
