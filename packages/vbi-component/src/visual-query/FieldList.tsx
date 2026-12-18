import { Check, ChevronDown, ChevronUp, Columns3, GripVertical, Search, X } from 'lucide-react'
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type RefObject } from 'react'

import { Button } from '../components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { sourceFieldRole, type SourceField } from '../query/sourceFields'
import { FieldIcon } from './FieldIcon'
import { type FieldType, FieldTypeFilter } from './FieldTypeFilter'
import styles from './editor.module.css'
import { DraggableField } from './fieldDrag'
import type { Role } from './model'

const DEFAULT_VISIBLE_PER_GROUP = 8
const VIRTUALIZE_THRESHOLD = 40
const FIELD_ROW_HEIGHT = 30
const VIRTUAL_OVERSCAN = 6

const FIELD_ROW_ACTIVE_CLASS =
  'bg-card font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-border/75 dark:shadow-[0_1px_2px_rgba(0,0,0,0.25)]'
const FIELD_ROW_ACTIVE_HOVER_CLASS =
  'hover:bg-accent/75 hover:ring-foreground/15 dark:hover:bg-accent dark:hover:ring-white/15'
const FIELD_ROW_INACTIVE_CLASS = 'font-normal text-foreground/85'
const FIELD_ROW_INACTIVE_HOVER_CLASS = 'hover:bg-accent hover:text-accent-foreground'

function fieldActiveDotClass(role: Role) {
  return role === 'dimensions' ? 'bg-blue-500 dark:bg-blue-400' : 'bg-emerald-500 dark:bg-emerald-400'
}

const SidebarFieldRow = memo(function SidebarFieldRow({
  field,
  role,
  active,
  onChoose,
}: {
  field: SourceField
  role: Role
  active: boolean
  onChoose: (field: SourceField) => void
}) {
  const source = useMemo(() => ({ fieldId: field.id }), [field.id])
  return (
    <DraggableField
      source={source}
      label={field.name}
      className='[content-visibility:auto] [contain-intrinsic-size:auto_28px]'
    >
      <button
        type='button'
        aria-label={field.name}
        title={field.name}
        onClick={() => onChoose(field)}
        className={cn(
          'group flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] transition-colors cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
          active
            ? `${FIELD_ROW_ACTIVE_CLASS} ${FIELD_ROW_ACTIVE_HOVER_CLASS}`
            : `${FIELD_ROW_INACTIVE_CLASS} ${FIELD_ROW_INACTIVE_HOVER_CLASS}`,
        )}
      >
        <FieldIcon field={field} role={role} />
        <span className='min-w-0 flex-1 truncate'>{field.name}</span>
        {active && (
          <span
            aria-hidden
            className={cn('size-1.5 shrink-0 rounded-full group-hover:hidden', fieldActiveDotClass(role))}
          />
        )}
        <GripVertical
          aria-hidden
          className='hidden size-3 shrink-0 text-muted-foreground/80 group-hover:inline-block'
          strokeWidth={1.75}
        />
      </button>
    </DraggableField>
  )
})

function VirtualizedFieldRows({
  items,
  role,
  activeFieldIds,
  onChoose,
  scrollRef,
  scrollTop,
  viewportHeight,
}: {
  items: SourceField[]
  role: Role
  activeFieldIds?: ReadonlySet<string>
  onChoose: (field: SourceField) => void
  scrollRef: RefObject<HTMLDivElement | null>
  scrollTop: number
  viewportHeight: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [sectionTop, setSectionTop] = useState(0)

  useEffect(() => {
    const el = containerRef.current
    const scroller = scrollRef.current
    if (!el || !scroller) return
    const offset = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
    setSectionTop(Math.max(0, offset))
  }, [scrollRef, items.length])

  const effectiveViewport = viewportHeight > 0 ? viewportHeight : 480
  const localScrollTop = Math.max(0, scrollTop - sectionTop)
  const startIndex = Math.max(0, Math.floor(localScrollTop / FIELD_ROW_HEIGHT) - VIRTUAL_OVERSCAN)
  const visibleCount = Math.ceil(effectiveViewport / FIELD_ROW_HEIGHT) + VIRTUAL_OVERSCAN * 2
  const endIndex = Math.min(items.length, startIndex + visibleCount)
  const topPad = startIndex * FIELD_ROW_HEIGHT
  const bottomPad = Math.max(0, (items.length - endIndex) * FIELD_ROW_HEIGHT)

  return (
    <div
      ref={containerRef}
      data-virtualized-fields={items.length}
      className='flex flex-col gap-0.5'
      style={{ paddingTop: topPad, paddingBottom: bottomPad }}
    >
      {items.slice(startIndex, endIndex).map((field) => (
        <SidebarFieldRow
          key={field.id}
          field={field}
          role={role}
          active={Boolean(activeFieldIds?.has(field.id))}
          onChoose={onChoose}
        />
      ))}
    </div>
  )
}

function SidebarFieldList({
  fields,
  onChoose,
  activeFieldIds,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  activeFieldIds?: ReadonlySet<string>
}) {
  const { t } = useTranslation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(480)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [expanded, setExpanded] = useState<Record<Role, boolean>>({
    dimensions: false,
    measures: false,
  })

  const normalizedTerm = deferredSearch.trim().toLocaleLowerCase()
  const filteredFields = useMemo(
    () => (normalizedTerm ? fields.filter((field) => field.name.toLocaleLowerCase().includes(normalizedTerm)) : fields),
    [fields, normalizedTerm],
  )

  const groups = useMemo(
    () =>
      (['dimensions', 'measures'] as const)
        .map((role) => ({
          role,
          items: filteredFields.filter((field) => sourceFieldRole(field) === role),
        }))
        .filter((group) => group.items.length > 0),
    [filteredFields],
  )

  const hasVirtualizedGroup = groups.some(
    ({ role, items }) => (Boolean(normalizedTerm) || expanded[role]) && items.length > VIRTUALIZE_THRESHOLD,
  )

  useEffect(() => {
    const el = scrollRef.current
    if (!hasVirtualizedGroup || !el) return
    const syncSize = () => {
      if (el.clientHeight > 0) {
        setViewportHeight(el.clientHeight)
      }
    }
    syncSize()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(syncSize)
    ro.observe(el)
    return () => ro.disconnect()
  }, [hasVirtualizedGroup])

  const handleScroll = useCallback(() => {
    if (!hasVirtualizedGroup || !scrollRef.current) return
    setScrollTop(scrollRef.current.scrollTop)
  }, [hasVirtualizedGroup])

  return (
    <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <div className='shrink-0 px-1.5 pb-2'>
        <div className='flex h-7 items-center gap-1.5 rounded-md border border-border/75 bg-card/90 px-2 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-[background-color,border-color,box-shadow] focus-within:border-ring focus-within:bg-card focus-within:ring-2 focus-within:ring-ring/20'>
          <Search className='size-3.5 shrink-0 text-muted-foreground/75' strokeWidth={1.6} aria-hidden />
          <input
            type='text'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('sql_vq_search')}
            placeholder={t('sql_vq_search')}
            className='h-full w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/75 outline-none'
          />
          {search && (
            <button
              type='button'
              aria-label={t('clear')}
              onClick={() => setSearch('')}
              className='inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground cursor-pointer'
            >
              <X className='size-3' strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(styles.sidebarScroll, 'vbi-ce-scroll min-h-0 flex-1 overflow-y-auto px-1.5 py-1')}
      >
        {!groups.length ? (
          <div className='px-2 py-6 text-center text-xs text-muted-foreground'>{t('sql_vq_no_fields')}</div>
        ) : (
          <div className='flex flex-col gap-2.5 pb-1'>
            {groups.map(({ role, items }, groupIndex) => {
              const isExpanded = Boolean(normalizedTerm) || expanded[role]
              const hasMore = items.length > DEFAULT_VISIBLE_PER_GROUP
              const shown = isExpanded ? items : items.slice(0, DEFAULT_VISIBLE_PER_GROUP)
              const remaining = items.length - DEFAULT_VISIBLE_PER_GROUP
              const shouldVirtualize = isExpanded && shown.length > VIRTUALIZE_THRESHOLD

              return (
                <section
                  key={role}
                  aria-label={t(`sql_vq_${role}`)}
                  className={cn(groupIndex > 0 && 'border-t border-border/55 pt-2.5')}
                >
                  <div className='mb-1 flex items-center justify-between px-1.5'>
                    <span className='text-[11px] font-medium text-muted-foreground'>{t(`sql_vq_${role}`)}</span>
                    <span className='text-[10px] tabular-nums text-muted-foreground/80'>{items.length}</span>
                  </div>
                  {shouldVirtualize ? (
                    <VirtualizedFieldRows
                      items={shown}
                      role={role}
                      activeFieldIds={activeFieldIds}
                      onChoose={onChoose}
                      scrollRef={scrollRef}
                      scrollTop={scrollTop}
                      viewportHeight={viewportHeight}
                    />
                  ) : (
                    <div className='flex flex-col gap-0.5'>
                      {shown.map((field) => (
                        <SidebarFieldRow
                          key={field.id}
                          field={field}
                          role={role}
                          active={Boolean(activeFieldIds?.has(field.id))}
                          onChoose={onChoose}
                        />
                      ))}
                    </div>
                  )}
                  {hasMore && !normalizedTerm && (
                    <Button
                      type='button'
                      variant='ghost'
                      size='xs'
                      onClick={() =>
                        setExpanded((current) => ({
                          ...current,
                          [role]: !current[role],
                        }))
                      }
                      className='mt-1 h-6 w-full justify-center gap-1 rounded-md text-[11px] font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className='size-3' strokeWidth={1.75} />
                          {t('sql_vq_collapse')}
                        </>
                      ) : (
                        <>
                          <ChevronDown className='size-3' strokeWidth={1.75} />
                          {t('sql_vq_expand_all')} ({remaining})
                        </>
                      )}
                    </Button>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export const FieldList = memo(function FieldList({
  fields,
  onChoose,
  draggable,
  autoFocus,
  activeFieldIds,
  selectedFieldId,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  draggable?: boolean
  autoFocus?: boolean
  activeFieldIds?: ReadonlySet<string>
  selectedFieldId?: string
}) {
  const { t } = useTranslation()
  const roleGroups = useMemo(
    () =>
      (['dimensions', 'measures'] as const)
        .map((role) => ({ role, group: fields.filter((field) => sourceFieldRole(field) === role) }))
        .filter(({ group }) => group.length > 0),
    [fields],
  )

  if (draggable) {
    return <SidebarFieldList fields={fields} onChoose={onChoose} activeFieldIds={activeFieldIds} />
  }

  return (
    <Command
      label={t('sql_vq_search')}
      className='min-h-0 min-w-0 flex-1 rounded-none bg-transparent [&>[data-slot=command-input-wrapper]>svg]:size-3.5 [&>[data-slot=command-input-wrapper]>svg]:stroke-[1.5] [&>[data-slot=command-input-wrapper]]:mx-1.5 [&>[data-slot=command-input-wrapper]]:my-1 [&>[data-slot=command-input-wrapper]]:h-7 [&>[data-slot=command-input-wrapper]]:shrink-0 [&>[data-slot=command-input-wrapper]]:rounded-md [&>[data-slot=command-input-wrapper]]:border [&>[data-slot=command-input-wrapper]]:bg-background [&>[data-slot=command-input-wrapper]]:px-2'
      filter={(_id, search, keywords) =>
        keywords?.some((name) => name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) ? 1 : 0
      }
    >
      <CommandInput
        autoFocus={autoFocus}
        aria-label={t('sql_vq_search')}
        placeholder={t('sql_vq_search')}
        className='h-7 text-xs'
      />
      <CommandList className={cn(styles.sidebarScroll, 'vbi-ce-scroll min-h-0 max-h-none flex-1 px-1 pb-1')}>
        <CommandEmpty className='px-2 py-3 text-xs text-muted-foreground'>{t('sql_vq_no_fields')}</CommandEmpty>
        {roleGroups.map(({ role, group }) => (
          <CommandGroup key={role} heading={t(`sql_vq_${role}`)}>
            {group.map((field) => {
              const isSelected = activeFieldIds ? activeFieldIds.has(field.id) : selectedFieldId === field.id
              return (
                <CommandItem
                  key={field.id}
                  value={field.id}
                  keywords={[field.name]}
                  aria-label={field.name}
                  title={field.name}
                  data-active={activeFieldIds && isSelected ? 'true' : undefined}
                  className='min-h-7 gap-2 py-1 text-[12.5px]'
                  onSelect={() => onChoose(field)}
                >
                  <FieldIcon field={field} role={role} />
                  <span className='min-w-0 flex-1 truncate'>{field.name}</span>
                  {isSelected && <Check className='ml-auto size-3.5 shrink-0 text-primary' aria-hidden />}
                </CommandItem>
              )
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  )
})

export const FieldPicker = memo(function FieldPicker({
  fields,
  onChoose,
  trigger,
  header,
  tooltip,
  selectedFieldId,
  activeFieldIds,
  multiple,
  autoFocus,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  trigger: React.ReactElement
  header?: React.ReactNode
  tooltip?: React.ReactNode
  selectedFieldId?: string
  activeFieldIds?: ReadonlySet<string>
  multiple?: boolean
  autoFocus?: boolean
}) {
  const [open, setOpen] = useState(false)
  const picked = useRef(false)
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          picked.current = false
        }
        setOpen(next)
      }}
    >
      {tooltip ? (
        <SimpleTooltip content={tooltip} side='top' disabled={open}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        </SimpleTooltip>
      ) : (
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      )}
      <PopoverContent
        align='start'
        onCloseAutoFocus={(event) => {
          if (picked.current) {
            event.preventDefault()
          }
        }}
        className='flex max-h-[min(24rem,var(--radix-popover-content-available-height))] w-60 flex-col p-1'
      >
        {header}
        <FieldList
          fields={fields}
          autoFocus={autoFocus}
          activeFieldIds={activeFieldIds}
          selectedFieldId={selectedFieldId}
          onChoose={(field) => {
            picked.current = true
            if (!multiple) {
              setOpen(false)
            }
            onChoose(field)
          }}
        />
      </PopoverContent>
    </Popover>
  )
})

export function parseActiveFieldIds(activeFieldKey: string): ReadonlySet<string> {
  const ids = new Set<string>()
  for (const part of activeFieldKey.split('\x01')) {
    if (!part) continue
    for (const id of part.split('\0')) {
      if (id) ids.add(id)
    }
  }
  return ids
}

export function useFieldSidebarState(fields: SourceField[]) {
  const [fieldType, setFieldType] = useState<FieldType>('all')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const handleCollapseSidebar = useCallback(() => setSidebarCollapsed(true), [])
  const visibleFields = useMemo(
    () => (fieldType === 'all' ? fields : fields.filter((field) => field.type === fieldType)),
    [fieldType, fields],
  )
  const fieldHeader = useMemo(
    () => <FieldTypeFilter value={fieldType} onChange={setFieldType} totalCount={visibleFields.length} />,
    [fieldType, visibleFields.length],
  )
  const sidebarHeader = useMemo(
    () => (
      <FieldTypeFilter
        value={fieldType}
        onChange={setFieldType}
        totalCount={visibleFields.length}
        onCollapse={handleCollapseSidebar}
      />
    ),
    [fieldType, handleCollapseSidebar, visibleFields.length],
  )
  return {
    visibleFields,
    fieldHeader,
    sidebarHeader,
    sidebarCollapsed,
    setSidebarCollapsed,
    collapseSidebar: handleCollapseSidebar,
  }
}

export const NarrowFieldPicker = memo(function NarrowFieldPicker({
  fields,
  header,
  onChoose,
}: {
  fields: SourceField[]
  header: React.ReactNode
  onChoose: (field: SourceField) => void
}) {
  const { t } = useTranslation()
  const fieldsLabel = t('sql_vq_fields')
  return (
    <span className={styles.narrow}>
      <FieldPicker
        fields={fields}
        header={header}
        tooltip={fieldsLabel}
        onChoose={onChoose}
        trigger={
          <Button variant='ghost' size='icon-sm' className='size-7' aria-label={fieldsLabel}>
            <Columns3 className='size-3.5' />
          </Button>
        }
      />
    </span>
  )
})
