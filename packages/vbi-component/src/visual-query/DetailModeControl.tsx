import { CircleHelp, Rows3 } from 'lucide-react'
import { memo, useId } from 'react'

import type { ChartEditing } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { Switch } from '../components/ui/switch'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { allowsDetailRows, setDetailRows } from '../query/model'

export const DetailModeControl = memo(function DetailModeControl({
  config,
  onChange,
  variant = 'inline',
}: Pick<ChartEditing, 'config' | 'onChange'> & {
  variant?: 'inline' | 'menu'
}) {
  const { t } = useTranslation()
  const id = useId()
  const detail = config.queryMode === 'detail'
  const blocked = !detail && !allowsDetailRows(config)
  const helpLabel = t('sql_vq_detail_help_label')
  const isMenu = variant === 'menu'

  return (
    <div
      data-testid={isMenu ? 'detail-mode-menu-item' : undefined}
      className={cn(
        isMenu
          ? 'flex min-h-7 w-full items-center justify-between gap-2 rounded-sm px-2 py-1 text-xs select-none transition-colors hover:bg-accent hover:text-accent-foreground'
          : 'inline-flex h-7 shrink-0 items-center whitespace-nowrap',
      )}
    >
      <div className={cn('inline-flex min-w-0 items-center', isMenu && 'gap-2')}>
        {isMenu && <Rows3 className='size-3.5 shrink-0 text-muted-foreground' strokeWidth={1.6} />}
        <div className='inline-flex min-w-0 items-center'>
          <Label
            htmlFor={id}
            className={cn(
              'inline-flex items-center text-xs font-normal',
              isMenu ? 'text-foreground' : 'h-full text-muted-foreground',
              blocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
            )}
          >
            {t('sql_vq_enable_detail')}
          </Label>
          <SimpleTooltip
            side={isMenu ? 'left' : 'bottom'}
            contentClassName='max-w-60 px-2.5 py-1.5 text-left text-xs leading-relaxed'
            content={
              <div className='space-y-1'>
                <div>{t('sql_vq_detail_help')}</div>
                {blocked && (
                  <div className='border-t border-background/15 pt-1 font-medium text-amber-300 dark:text-amber-700'>
                    {t('sql_vq_detail_blocked')}
                  </div>
                )}
              </div>
            }
          >
            <Button
              type='button'
              size='icon-sm'
              variant='ghost'
              className={cn('text-muted-foreground hover:text-foreground', isMenu ? 'ml-0.5 size-5' : 'size-6')}
              aria-label={helpLabel}
            >
              <CircleHelp className='size-3.5' />
            </Button>
          </SimpleTooltip>
        </div>
      </div>
      <Switch
        id={id}
        className={cn(!isMenu && 'ml-1')}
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
