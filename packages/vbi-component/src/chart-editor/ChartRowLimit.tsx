import { memo } from 'react'

import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { chartRowLimit, editedChartRowLimit, MAX_CHART_ROWS } from '../query/model'

export const ChartRowLimit = memo(function ChartRowLimit({
  value,
  onChange,
  reduceOnly = false,
}: {
  value?: number
  reduceOnly?: boolean
  onChange: (limit: number) => void
}) {
  const { t } = useTranslation()
  const limit = chartRowLimit(value)
  const max = reduceOnly ? limit : MAX_CHART_ROWS
  const help = reduceOnly ? t('sql_vq_reduce_limit') : t('sql_vq_limit_help', { max })
  return (
    <Label className='font-normal leading-normal inline-flex items-center gap-1.5 text-xs text-muted-foreground'>
      {t('sql_vq_limit')}
      <SimpleTooltip content={help} side='bottom' contentClassName='max-w-60 text-left leading-relaxed'>
        <Input
          key={limit}
          aria-label={t('sql_vq_limit')}
          aria-description={help}
          defaultValue={limit}
          placeholder={String(max)}
          type='number'
          min={1}
          max={max}
          step={1}
          className='h-7 w-[4.25rem] bg-muted/65 px-2 text-xs text-foreground tabular-nums hover:bg-muted focus-visible:bg-card dark:bg-muted/40 dark:hover:bg-muted/70 dark:focus-visible:bg-card md:text-xs'
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const input = e.currentTarget
            const empty = input.value === '' && !input.validity.badInput
            const committed = Math.min(max, editedChartRowLimit(empty ? undefined : input.valueAsNumber, limit))
            input.value = String(committed)
            if (committed !== limit) {
              onChange(committed)
            }
          }}
        />
      </SimpleTooltip>
    </Label>
  )
})
