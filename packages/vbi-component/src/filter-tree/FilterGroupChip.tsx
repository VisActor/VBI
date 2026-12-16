import { X } from 'lucide-react'
import { memo, useCallback, useMemo, useState } from 'react'

import { Button } from '../components/ui/button'
import { PopoverTrigger } from '../components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip'
import type { FilterRole } from '../visual-query/model'
import { shelfChipClass } from '../visual-query/shelfChip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FilterExpressionPreview } from './FilterExpressionPreview'
import { FilterGroupPopover } from './FilterGroupPopover'
import { logicTone } from './logicTone'
import { type FilterTreeGroup, formatFilterGroupSummary } from './tree-model'

export interface FilterGroupChipProps<TGroup extends FilterTreeGroup = FilterTreeGroup> {
  group: TGroup
  fields: SourceField[]
  role?: FilterRole
  searchFilterValues?: SearchFilterValues
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onChange: (nextGroup: TGroup) => void
  onRemove: () => void
  onEmptyClose?: () => void
  onExpandToDialog?: (draftGroup: TGroup) => void
  maxDepth?: number
  className?: string
}

function FilterGroupChipImpl<TGroup extends FilterTreeGroup = FilterTreeGroup>({
  group,
  fields,
  role = 'whereFilter',
  searchFilterValues,
  open: controlledOpen,
  onOpenChange,
  onChange,
  onRemove,
  onEmptyClose,
  onExpandToDialog,
  maxDepth = 3,
  className,
}: FilterGroupChipProps<TGroup>) {
  const { t } = useTranslation()
  const [internalOpen, setInternalOpen] = useState(false)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(nextOpen)
      }
      onOpenChange?.(nextOpen)
    },
    [controlledOpen, onOpenChange],
  )

  const handleTooltipOpenChange = useCallback(
    (next: boolean) => {
      setTooltipOpen(!open && next)
    },
    [open],
  )

  const summary = useMemo(() => formatFilterGroupSummary(group, fieldsById, t), [group, fieldsById, t])
  const tone = logicTone[group.op]

  return (
    <div
      data-slot='filter-group-chip'
      data-group-id={group.id}
      className={cn(shelfChipClass.container, tone.groupChip, open && 'ring-1 ring-ring/60', className)}
    >
      <FilterGroupPopover
        open={open}
        onOpenChange={handleOpenChange}
        group={group}
        fields={fields}
        role={role}
        searchFilterValues={searchFilterValues}
        onChange={onChange}
        onEmptyClose={onEmptyClose}
        onExpandToDialog={onExpandToDialog}
        maxDepth={maxDepth}
      >
        {/* Keep Tooltip always controlled and tree invariant so PopoverTrigger never unmounts */}
        <Tooltip open={!open && tooltipOpen} onOpenChange={handleTooltipOpenChange}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button
                type='button'
                size='xs'
                variant='ghost'
                data-slot='filter-group-chip-trigger'
                aria-label={`${t('sql_vq_filter_group')} (${group.op.toUpperCase()}) · ${summary}`}
                aria-haspopup='dialog'
                className={cn(shelfChipClass.groupTrigger, 'max-w-64')}
              >
                <span
                  className={cn(
                    'inline-flex h-[18px] shrink-0 items-center rounded-full px-1.5 font-mono text-[10.5px] font-semibold leading-none',
                    tone.groupBadge,
                  )}
                >
                  {group.op.toUpperCase()}
                </span>
                <span className='min-w-0 truncate text-foreground'>{summary}</span>
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent className='max-w-md px-3 py-2 text-left text-pretty'>
            <FilterExpressionPreview value={group} fieldsById={fieldsById} variant='tooltip' />
          </TooltipContent>
        </Tooltip>
      </FilterGroupPopover>

      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        className={shelfChipClass.removeButton}
        data-drag-action
        aria-label={t('sql_vq_remove', { name: summary })}
        onClick={onRemove}
      >
        <X className='size-3' strokeWidth={1.5} />
      </Button>
    </div>
  )
}

export const FilterGroupChip = memo(FilterGroupChipImpl) as typeof FilterGroupChipImpl
