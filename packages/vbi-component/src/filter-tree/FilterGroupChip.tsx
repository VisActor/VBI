import { X } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'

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
  /** Optional remove callback; when omitted, the chip's remove button is hidden. */
  onRemove?: () => void
  onEmptyClose?: () => void
  onExpandToDialog?: (draftGroup: TGroup) => void
  /** Allow adding or removing clauses inside the group popover (defaults to true). */
  allowAddRemove?: boolean
  /** Visual surface variant matching edit shelf or preview bar filter chips. */
  variant?: 'shelf' | 'preview'
  /** Optional custom tooltip content (e.g. full filter logic with this group highlighted). */
  tooltipContent?: ReactNode
  tooltipSide?: 'top' | 'bottom'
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
  allowAddRemove = true,
  variant = 'shelf',
  tooltipContent,
  tooltipSide = 'top',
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
  const surfaceClass =
    variant === 'preview'
      ? 'bg-muted/70 text-foreground transition-colors hover:bg-accent dark:bg-secondary/90 dark:hover:bg-accent'
      : 'bg-card ring-1 ring-black/[0.08] shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:bg-accent/70 hover:ring-black/[0.18] dark:bg-secondary/90 dark:ring-white/[0.1] dark:shadow-none dark:hover:bg-accent dark:hover:ring-white/[0.18]'

  return (
    <div
      data-slot='filter-group-chip'
      data-group-id={group.id}
      className={cn(
        shelfChipClass.container,
        !onRemove && 'pr-0',
        surfaceClass,
        open && (variant === 'preview' ? 'bg-accent ring-1 ring-ring/50' : 'ring-ring/60 dark:ring-ring/60'),
        className,
      )}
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
        allowAddRemove={allowAddRemove}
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
                className={cn(shelfChipClass.groupTrigger, !onRemove && 'pr-2.5', 'max-w-64')}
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
          <TooltipContent
            side={tooltipSide}
            className='max-w-[min(40rem,calc(100vw-2rem))] px-3.5 py-2.5 text-left text-pretty'
          >
            {tooltipContent ?? (
              <FilterExpressionPreview
                value={group}
                fieldsById={fieldsById}
                variant='tooltip'
                label={t(`sql_vq_${role}`)}
              />
            )}
          </TooltipContent>
        </Tooltip>
      </FilterGroupPopover>

      {onRemove && (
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
      )}
    </div>
  )
}

export const FilterGroupChip = memo(FilterGroupChipImpl) as typeof FilterGroupChipImpl
