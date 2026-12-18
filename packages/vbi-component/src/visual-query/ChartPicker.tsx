import { ChevronDown } from 'lucide-react'
import { memo, useState } from 'react'

import { Button } from '../components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { ChartType } from '../render/catalog'
import ChartDirectory from './ChartDirectory'
import { chartIcons } from './chartIcons'

export const ChartPicker = memo(function ChartPicker({
  value,
  onChange,
  variant = 'toolbar',
}: {
  value: ChartType
  onChange: (chart: ChartType) => void
  variant?: 'toolbar' | 'sidebar'
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const Icon = chartIcons[value] ?? chartIcons.table
  const isSidebar = variant === 'sidebar'
  const chartLabel = t(`sql_vq_chart_${value}`)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          size='xs'
          variant='ghost'
          className={cn(
            'max-w-full gap-1.5 px-2 text-[13px]',
            isSidebar
              ? 'min-w-0 bg-foreground/[0.045] font-medium text-foreground hover:bg-foreground/[0.085] aria-expanded:bg-foreground/[0.085] dark:bg-white/[0.07] dark:hover:bg-white/[0.12] dark:aria-expanded:bg-white/[0.12]'
              : 'bg-muted/70 hover:bg-accent',
          )}
          aria-label={t('sql_vq_select_chart', {
            chart: chartLabel,
          })}
        >
          <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' strokeWidth={1.5} />
          <span className='truncate'>{chartLabel}</span>
          <ChevronDown className='size-3 shrink-0 text-muted-foreground' strokeWidth={1.5} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side='bottom'
        sideOffset={4}
        align='start'
        aria-label={t('sql_vq_chart_type')}
        collisionPadding={8}
        className='w-[min(29rem,calc(100vw-1rem))] overflow-hidden p-0'
      >
        <ChartDirectory value={value} onChoose={onChange} />
      </PopoverContent>
    </Popover>
  )
})
