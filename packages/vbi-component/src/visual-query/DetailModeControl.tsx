import { CircleHelp } from 'lucide-react'
import { memo, useId } from 'react'

import type { ChartEditing } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { Switch } from '../components/ui/switch'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { allowsDetailRows, setDetailRows } from '../query/model'

export const DetailModeControl = memo(function DetailModeControl({
  config,
  onChange,
}: Pick<ChartEditing, 'config' | 'onChange'>) {
  const { t } = useTranslation()
  const id = useId()
  const detail = config.queryMode === 'detail'
  const blocked = !detail && !allowsDetailRows(config)
  const helpLabel = t('sql_vq_detail_help_label')

  return (
    <div className='mx-1 inline-flex h-7 shrink-0 items-center whitespace-nowrap'>
      <Label
        htmlFor={id}
        className={cn(
          'inline-flex h-full items-center text-xs font-normal text-muted-foreground',
          blocked ? 'cursor-not-allowed' : 'cursor-pointer',
        )}
      >
        {t('sql_vq_enable_detail')}
      </Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type='button'
            size='icon-sm'
            variant='ghost'
            className='size-6 text-muted-foreground'
            aria-label={helpLabel}
          >
            <CircleHelp className='size-3.5' />
          </Button>
        </PopoverTrigger>
        <PopoverContent align='start' aria-label={helpLabel} className='grid w-64 gap-2 p-3 text-xs leading-relaxed'>
          <p>{t('sql_vq_detail_help')}</p>
          {blocked && <p className='font-medium'>{t('sql_vq_detail_blocked')}</p>}
        </PopoverContent>
      </Popover>
      <Switch
        id={id}
        className='ml-1'
        checked={detail}
        disabled={blocked}
        aria-describedby={blocked ? id + '-reason' : undefined}
        onCheckedChange={(checked) => onChange((current) => setDetailRows(current, checked))}
      />
      {blocked && (
        <span id={id + '-reason'} className='sr-only'>
          {t('sql_vq_detail_blocked')}
        </span>
      )}
    </div>
  )
})
