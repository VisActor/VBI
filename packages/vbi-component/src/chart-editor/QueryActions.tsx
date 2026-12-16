import { Check, Copy, FileSpreadsheet, ImageDown, Loader2 } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { chartBindings, type QueryConfig } from '../query/model'
import type { QueryOutput } from '../query/protocol'
import type { ReadChartPng } from './chartImage'
import type { OutputColumn } from './exportCsv'

function exportColumns(config: QueryConfig, rows?: Record<string, unknown>[]): OutputColumn[] {
  const bindings = chartBindings(config)
  if (bindings.length) {
    return bindings.map((binding) => ({
      id: binding.id,
      label: binding.alias || ('field' in binding ? binding.field : binding.id),
    }))
  }
  const first = rows?.[0]
  return first ? Object.keys(first).map((id) => ({ id, label: id })) : []
}

export function useQueryExportActions({
  output,
  config,
  getConfig,
  readPng,
}: {
  output?: QueryOutput
  config?: QueryConfig
  getConfig?: () => QueryConfig
  readPng: ReadChartPng | null
}) {
  const { t } = useTranslation()
  const [csvBusy, setCsvBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [feedbackError, setFeedbackError] = useState<string | null>(null)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current)
    },
    [],
  )

  const rows = output?.seed.dataset as Record<string, unknown>[] | undefined
  const hasRows = Boolean(rows?.length)

  const handleCsv = useCallback(async () => {
    if (!rows?.length || csvBusy) return
    const activeConfig = getConfig ? getConfig() : config
    if (!activeConfig) return
    setCsvBusy(true)
    setFeedbackError(null)
    try {
      const { downloadLocalCsv } = await import('./exportCsv')
      await downloadLocalCsv(exportColumns(activeConfig, rows), rows)
    } catch {
      setFeedbackError(t('sql_vq_csv_failed'))
    } finally {
      setCsvBusy(false)
    }
  }, [rows, csvBusy, getConfig, config, t])

  const handlePng = useCallback(async () => {
    if (!readPng) return
    setFeedbackError(null)
    try {
      const { downloadChartPng } = await import('./chartImage')
      await downloadChartPng(readPng)
    } catch {
      setFeedbackError(t('sql_vq_render_error'))
    }
  }, [readPng, t])

  const handleCopyPng = useCallback(async () => {
    if (!readPng) return
    setFeedbackError(null)
    try {
      const { copyChartPng } = await import('./chartImage')
      await copyChartPng(readPng)
      setCopied(true)
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setFeedbackError(t('sql_vq_copy_png_failed'))
    }
  }, [readPng, t])

  return {
    hasRows,
    csvBusy,
    copied,
    feedbackError,
    handleCsv,
    handlePng,
    handleCopyPng,
  }
}

export const QueryActions = memo(function QueryActions({
  output,
  config,
  getConfig,
  readPng,
}: {
  output?: QueryOutput
  config?: QueryConfig
  getConfig?: () => QueryConfig
  readPng: ReadChartPng | null
}) {
  const { t } = useTranslation()
  const { hasRows, csvBusy, copied, feedbackError, handleCsv, handlePng, handleCopyPng } = useQueryExportActions({
    output,
    config,
    getConfig,
    readPng,
  })

  return (
    <>
      <SimpleTooltip content={feedbackError ?? t('sql_vq_download_csv')} side='bottom'>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          className='h-7 gap-1 px-1.5 font-normal text-muted-foreground hover:text-foreground'
          aria-label={t('sql_vq_download_csv')}
          aria-busy={csvBusy || undefined}
          disabled={!hasRows || csvBusy}
          onClick={() => void handleCsv()}
        >
          {csvBusy ? (
            <Loader2 className='size-3.5 animate-spin stroke-[1.5]' />
          ) : (
            <FileSpreadsheet className='size-3.5 stroke-[1.5]' />
          )}
          CSV
        </Button>
      </SimpleTooltip>
      <SimpleTooltip content={t('sql_vq_export_png')} side='bottom'>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          className='h-7 gap-1 px-1.5 font-normal text-muted-foreground hover:text-foreground'
          aria-label={t('sql_vq_export_png')}
          disabled={!hasRows || !readPng}
          onClick={() => void handlePng()}
        >
          <ImageDown className='size-3.5 stroke-[1.5]' />
          PNG
        </Button>
      </SimpleTooltip>
      <SimpleTooltip content={copied ? t('copied_to_clipboard') : t('copy_picture')} side='bottom'>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className={cn('size-7 text-muted-foreground hover:text-foreground', copied && 'text-primary')}
          aria-label={t('copy_picture')}
          disabled={!hasRows || !readPng}
          onClick={() => void handleCopyPng()}
        >
          {copied ? <Check className='size-3.5 stroke-[1.5]' /> : <Copy className='size-3.5 stroke-[1.5]' />}
        </Button>
      </SimpleTooltip>
    </>
  )
})
