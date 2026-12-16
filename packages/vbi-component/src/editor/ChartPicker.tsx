import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import type { ChartType } from '../render/catalog'
import ChartDirectory from './ChartDirectory'
import { chartIcons } from './chartIcons'
import motion from './menuMotion.module.css'

export function ChartPicker({ value, onChange }: { value: ChartType; onChange: (chart: ChartType) => void }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const Icon = chartIcons[value] ?? chartIcons.table
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          size='xs'
          variant='ghost'
          className='max-w-full gap-1.5 bg-muted/50 px-2 text-[13px] hover:bg-muted'
          aria-label={t('sql_vq_select_chart', {
            chart: t(`sql_vq_chart_${value}`),
          })}
        >
          <Icon aria-hidden='true' className='size-3.5 text-muted-foreground' strokeWidth={1.5} />
          <span className='truncate'>{t(`sql_vq_chart_${value}`)}</span>
          <ChevronDown className='size-3 text-muted-foreground' strokeWidth={1.5} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        aria-label={t('sql_vq_chart_type')}
        collisionPadding={8}
        className={`${motion.surface} w-[min(29rem,calc(100vw-1rem))] overflow-hidden p-0`}
      >
        <ChartDirectory
          value={value}
          onChoose={(chart) => {
            onChange(chart)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
