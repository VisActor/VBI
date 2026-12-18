import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'

import { Button } from '../components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '../components/ui/popover'
import type { FilterRole } from '../visual-query/model'
import { useTranslation } from '../i18n'
import type { SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FilterTreeEditor } from './FilterTreeEditor'
import {
  createDefaultCondition,
  type FilterTreeGroup,
  hasIncompleteFilterCondition,
  pruneFilterTree,
} from './tree-model'

export interface FilterGroupPopoverProps<TGroup extends FilterTreeGroup = FilterTreeGroup> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Virtual anchor element when not wrapping a trigger child (e.g. "+ Group" button). */
  anchor?: HTMLElement | null
  /** Optional trigger element rendered inside the Popover root (e.g. Tooltip + PopoverTrigger). */
  children?: ReactNode
  group: TGroup
  fields: SourceField[]
  role?: FilterRole
  searchFilterValues?: SearchFilterValues
  onChange: (nextGroup: TGroup) => void
  onEmptyClose?: () => void
  onExpandToDialog?: (draftGroup: TGroup) => void
  /** Allow adding or removing conditions inside the popover (defaults to true). */
  allowAddRemove?: boolean
  maxDepth?: number
}

function seedDraft<TGroup extends FilterTreeGroup>(group: TGroup, role: FilterRole, fields: SourceField[]): TGroup {
  if (group.conditions.length > 0) {
    return group
  }
  const seed = createDefaultCondition(role, fields)
  return seed ? ({ ...group, conditions: [seed] } as TGroup) : group
}

function FilterGroupPopoverImpl<TGroup extends FilterTreeGroup = FilterTreeGroup>({
  open,
  onOpenChange,
  anchor,
  children,
  group,
  fields,
  role = 'whereFilter',
  searchFilterValues,
  onChange,
  onEmptyClose,
  onExpandToDialog,
  allowAddRemove = true,
  maxDepth = 3,
}: FilterGroupPopoverProps<TGroup>) {
  const { t } = useTranslation()
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  const [draft, setDraft] = useState<TGroup>(() => (open ? seedDraft(group, role, fields) : group))
  const lastSyncedRef = useRef<{ open: boolean; id: string }>({ open, id: group.id })
  // Stable RefObject for Radix PopoverAnchor so virtualRef identity never changes between renders
  const anchorRef = useRef<HTMLElement | null>(anchor ?? null)
  anchorRef.current = anchor ?? null

  const latestRef = useRef({
    draft,
    role,
    fieldsById,
    allowAddRemove,
    onChange,
    onEmptyClose,
    onOpenChange,
    onExpandToDialog,
  })
  latestRef.current = {
    draft,
    role,
    fieldsById,
    allowAddRemove,
    onChange,
    onEmptyClose,
    onOpenChange,
    onExpandToDialog,
  }

  useEffect(() => {
    if (lastSyncedRef.current.open === open && lastSyncedRef.current.id === group.id) {
      return
    }
    lastSyncedRef.current = { open, id: group.id }
    setDraft(open ? seedDraft(group, role, fields) : group)
    // Only re-seed when opening or switching group id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, group.id])

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    latestRef.current.onOpenChange(nextOpen)
  }, [])

  const applyDisabled = useMemo(
    () => !allowAddRemove && hasIncompleteFilterCondition(draft, role, fieldsById),
    [allowAddRemove, draft, fieldsById, role],
  )

  const handleApply = useCallback(() => {
    const {
      draft: currentDraft,
      role: currentRole,
      fieldsById: map,
      allowAddRemove: canAddRemove,
      onChange: commit,
      onEmptyClose: emptyClose,
      onOpenChange: notifyOpen,
    } = latestRef.current
    if (!canAddRemove && hasIncompleteFilterCondition(currentDraft, currentRole, map)) {
      return
    }
    const sanitized = pruneFilterTree(currentDraft, currentRole, map)
    if (sanitized.conditions.length === 0 && emptyClose) {
      emptyClose()
    } else {
      commit(sanitized)
    }
    notifyOpen(false)
  }, [])

  const handleExpand = useCallback(() => {
    const { draft: currentDraft, onOpenChange: notifyOpen, onExpandToDialog: expand } = latestRef.current
    notifyOpen(false)
    expand?.(currentDraft)
  }, [])

  const handleCancel = useCallback(() => handleOpenChange(false), [handleOpenChange])

  const shelfLabel = t(`sql_vq_${role}`)

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {anchor && <PopoverAnchor virtualRef={anchorRef as RefObject<HTMLElement>} />}
      {children}
      <PopoverContent
        align='start'
        collisionPadding={8}
        data-slot='filter-group-popover'
        aria-label={`${t('sql_vq_filter_group')} · ${shelfLabel}`}
        onInteractOutside={(event) => {
          const target = (event.detail?.originalEvent?.target ?? event.target) as Node | null
          if (anchor && target && anchor.contains(target)) {
            event.preventDefault()
          }
        }}
        className='flex w-[min(35rem,calc(100vw-1rem))] max-h-[min(32rem,var(--radix-popover-content-available-height))] flex-col overflow-hidden p-0'
      >
        <div className='flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2'>
          <span className='text-[13px] font-medium text-foreground'>
            {t('sql_vq_filter_group')}
            <span className='ml-1 font-normal text-muted-foreground'>· {shelfLabel}</span>
          </span>
          {onExpandToDialog && (
            <Button
              type='button'
              variant='ghost'
              size='xs'
              onClick={handleExpand}
              className='h-6 px-2 text-xs text-muted-foreground hover:text-foreground'
            >
              {t('sql_vq_open_full_editor')}
            </Button>
          )}
        </div>
        <div className='vbi-ce-scroll min-h-0 flex-1 overflow-y-auto p-3'>
          <FilterTreeEditor
            value={draft}
            onChange={setDraft}
            fields={fields}
            role={role}
            searchFilterValues={searchFilterValues}
            compact
            allowAddRemove={allowAddRemove}
            maxDepth={maxDepth}
          />
        </div>
        <div className='flex shrink-0 items-center justify-end gap-1.5 border-t border-border/70 px-3.5 py-2'>
          <Button type='button' variant='ghost' size='xs' onClick={handleCancel}>
            {t('sql_vq_cancel')}
          </Button>
          <Button type='button' size='xs' disabled={applyDisabled} onClick={handleApply}>
            {t('sql_vq_apply')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export const FilterGroupPopover = memo(FilterGroupPopoverImpl) as typeof FilterGroupPopoverImpl
