import { ListFilter } from 'lucide-react'
import { memo } from 'react'

import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import motion from './menuMotion.module.css'

export type FieldType = SourceField['type'] | 'all'

const types = ['all', 'string', 'number', 'date', 'datetime'] as const
const labels = {
  all: 'sql_vq_field_type_all',
  string: 'text',
  number: 'number',
  date: 'sql_vq_field_type_date',
  datetime: 'sql_vq_field_type_datetime',
} as const satisfies Record<FieldType, string>

export const FieldTypeFilter = memo(function FieldTypeFilter({
  value,
  onChange,
  totalCount,
}: {
  value: FieldType
  onChange: (type: FieldType) => void
  totalCount?: number
}) {
  const { t } = useTranslation()
  const filtered = value !== 'all'
  return (
    <header className='flex items-center justify-between gap-1.5 px-3 pt-2.5 pb-1.5'>
      <div className='flex min-w-0 items-center gap-1.5'>
        <span className='truncate text-xs font-semibold tracking-tight text-foreground'>{t('sql_vq_fields')}</span>
        {totalCount !== undefined && (
          <span className='inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1 text-[10px] font-medium tabular-nums text-muted-foreground'>
            {totalCount}
          </span>
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            size='xs'
            className={cn(
              'h-6 min-w-0 gap-1 rounded-md px-1.5 text-[11px] font-normal',
              filtered
                ? 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
            aria-label={`${t('sql_metadata_field_type')} · ${t(labels[value])}`}
          >
            <ListFilter className='size-3 shrink-0' strokeWidth={1.6} />
            <span className='truncate'>{t(labels[value])}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className={motion.surface}>
          <DropdownMenuRadioGroup value={value} aria-label={t('sql_metadata_field_type')}>
            {types.map((type) => (
              <DropdownMenuRadioItem
                key={type}
                value={type}
                className='min-h-7 py-1 text-xs'
                onSelect={() => onChange(type)}
                indicator={<DropdownMenuRadioItemIndicator className='text-primary' />}
              >
                {t(labels[type])}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
})
