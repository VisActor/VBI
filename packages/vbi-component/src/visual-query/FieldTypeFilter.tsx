import { Layers, ListFilter, PanelLeftClose } from 'lucide-react'
import { memo, useState } from 'react'

import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { FieldTypeIcon } from './FieldIcon'

export type FieldType = SourceField['type'] | 'all'

const types = ['all', 'string', 'number', 'date', 'datetime'] as const
const labels = {
  all: 'sql_vq_field_type_all',
  string: 'text',
  number: 'number',
  date: 'sql_vq_field_type_date',
  datetime: 'sql_vq_field_type_datetime',
} as const satisfies Record<FieldType, string>

export const SidebarCollapseButton = memo(function SidebarCollapseButton({ onCollapse }: { onCollapse: () => void }) {
  const { t } = useTranslation()
  return (
    <SimpleTooltip content={t('sql_vq_collapse_fields')} side='bottom'>
      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        data-sidebar-collapse
        className='size-6 shrink-0 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground'
        aria-label={t('sql_vq_collapse_fields')}
        onClick={onCollapse}
      >
        <PanelLeftClose className='size-3.5 shrink-0' strokeWidth={1.6} />
      </Button>
    </SimpleTooltip>
  )
})

export const FieldTypeFilter = memo(function FieldTypeFilter({
  value,
  onChange,
  totalCount,
  onCollapse,
}: {
  value: FieldType
  onChange: (type: FieldType) => void
  totalCount?: number
  onCollapse?: () => void
}) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const filtered = value !== 'all'
  const filterLabel = `${t('sql_metadata_field_type')} · ${t(labels[value])}`
  return (
    <header className='flex items-center justify-between gap-1.5 px-2 pt-2 pb-1.5'>
      <div className='flex min-w-0 items-center gap-1.5'>
        <span className='truncate text-xs font-semibold tracking-tight text-foreground'>{t('sql_vq_fields')}</span>
        {totalCount !== undefined && (
          <span className='inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground/[0.06] px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground'>
            {totalCount}
          </span>
        )}
      </div>
      <div className='flex shrink-0 items-center gap-0.5'>
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <SimpleTooltip content={filterLabel} side='bottom' disabled={menuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                data-field-type-filter
                className={cn(
                  'size-6 rounded-md',
                  filtered
                    ? 'bg-primary/12 text-primary hover:bg-primary/18 hover:text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
                aria-label={filterLabel}
              >
                <ListFilter className='size-3.5 shrink-0' strokeWidth={1.6} />
              </Button>
            </DropdownMenuTrigger>
          </SimpleTooltip>
          <DropdownMenuContent align='end'>
            <DropdownMenuRadioGroup value={value} aria-label={t('sql_metadata_field_type')}>
              {types.map((type) => (
                <DropdownMenuRadioItem
                  key={type}
                  value={type}
                  className='min-h-7 py-1 text-xs'
                  onSelect={() => onChange(type)}
                  indicator={<DropdownMenuRadioItemIndicator className='text-primary' />}
                >
                  <span className='flex items-center gap-2'>
                    {type === 'all' ? (
                      <span
                        aria-hidden
                        className='inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground'
                      >
                        <Layers className='size-3.5' strokeWidth={1.75} />
                      </span>
                    ) : (
                      <FieldTypeIcon type={type} />
                    )}
                    <span>{t(labels[type])}</span>
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {onCollapse && <SidebarCollapseButton onCollapse={onCollapse} />}
      </div>
    </header>
  )
})
