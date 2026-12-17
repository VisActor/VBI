import { Braces, Filter, SlidersHorizontal, X } from 'lucide-react'
import { memo, useCallback, useMemo, useRef, useState, type RefObject } from 'react'

import type { EditChart } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip'
import {
  FilterExpressionPreview,
  FilterGroupChip,
  FilterGroupPopover,
  FilterTreeDialog,
  appendClauseToGroup,
  createEmptyGroup,
  formatFilterGroupSummary,
  isFilterTreeGroup,
  replaceGroupInTree,
  type FilterTreeGroup,
} from '../filter-tree'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { QueryConfig, SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { BindingMenu } from './BindingMenu'
import { fieldTone } from './FieldIcon'
import { FilterLogicMenu } from './FilterLogicMenu'
import { FilterMenu, type FilterMenuTarget } from './FilterMenu'
import { Shelf, ShelfIconButton } from './Shelf'
import { DraggableField } from './fieldDrag'
import { filterLabel } from './filter-labels'
import {
  filterEditForDrop,
  filterValueScope,
  moveFilter,
  saveFilter,
  setFilterLogic,
  type FilterNode,
} from './filter-model'
import {
  type Binding,
  type BindingPatch,
  type FilterRole,
  type Measure,
  putBinding,
  type Role,
  type SourceDrag,
  updateBinding,
  withoutBinding,
} from './model'
import { shelfChipClass } from './shelfChip'

const ShelfBindingItem = memo(function ShelfBindingItem({
  role,
  node,
  field,
  queryMode,
  configRef,
  onChange,
  onOpenMeasureFilters,
}: {
  role: Role
  node: Binding
  field: SourceField
  queryMode: QueryConfig['queryMode']
  configRef: RefObject<QueryConfig>
  onChange: (edit: EditChart) => void
  onOpenMeasureFilters: (measure: Measure, anchor: HTMLButtonElement) => void
}) {
  const handleSave = useCallback(
    (patch: BindingPatch) => onChange((current) => updateBinding(current, role, node.id, patch)),
    [node.id, onChange, role],
  )
  const handleRemove = useCallback(
    () => onChange((current) => withoutBinding(current, role, node.id)),
    [node.id, onChange, role],
  )
  const handleFilters = useCallback(
    (anchor: HTMLButtonElement) => onOpenMeasureFilters(node as Measure, anchor),
    [node, onOpenMeasureFilters],
  )

  return (
    <BindingMenu
      item={node}
      role={role}
      field={field}
      queryMode={queryMode}
      configRef={configRef}
      onSave={handleSave}
      onFilters={role === 'measures' ? handleFilters : undefined}
      onRemove={handleRemove}
    />
  )
})

export const BindingShelf = memo(function BindingShelf({
  role,
  items,
  fields,
  fieldsById,
  queryMode,
  configRef,
  onChange,
  onOpenMeasureFilters,
}: {
  role: Role
  items: readonly Binding[]
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  queryMode: QueryConfig['queryMode']
  configRef: RefObject<QueryConfig>
  onChange: (edit: EditChart) => void
  onOpenMeasureFilters: (measure: Measure, anchor: HTMLButtonElement) => void
}) {
  const { t } = useTranslation()
  const handleAdd = useCallback(
    (f: SourceField) => onChange((current) => putBinding(current, f, role)),
    [onChange, role],
  )
  const handleDrop = useCallback(
    (source: SourceDrag, before: string | undefined) => {
      const field = fieldsById.get(source.fieldId)
      if (field) {
        onChange((current) => putBinding(current, field, role, { source, before }))
      }
    },
    [fieldsById, onChange, role],
  )

  return (
    <Shelf
      role={role}
      label={t(`sql_vq_${role}`)}
      addLabel={t(`sql_vq_add_${role}`)}
      fields={fields}
      onAdd={handleAdd}
      onDrop={handleDrop}
    >
      {items.map((node) => {
        const field = fieldsById.get(node.field)
        if (!field) {
          return null
        }
        return (
          <ShelfBindingItem
            key={node.id}
            role={role}
            node={node}
            field={field}
            queryMode={queryMode}
            configRef={configRef}
            onChange={onChange}
            onOpenMeasureFilters={onOpenMeasureFilters}
          />
        )
      })}
    </Shelf>
  )
})

const ShelfFilterConditionItem = memo(function ShelfFilterConditionItem({
  role,
  node,
  field,
  fieldsById,
  rootGroup,
  isEditing,
  onEditCondition,
  onRemoveCondition,
}: {
  role: FilterRole
  node: FilterNode
  field: SourceField
  fieldsById: Map<string, SourceField>
  rootGroup: FilterTreeGroup
  isEditing: boolean
  onEditCondition: (role: FilterRole, field: SourceField, item: FilterNode, anchor: HTMLButtonElement) => void
  onRemoveCondition: (role: FilterRole, id: string) => void
}) {
  const { t } = useTranslation()
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const name = useMemo(() => filterLabel(node, field, t), [node, field, t])
  const source = useMemo(() => ({ from: role, bindingId: node.id, fieldId: field.id }), [role, node.id, field.id])
  const highlightIds = useMemo(() => new Set([node.id]), [node.id])
  const handleTooltipOpenChange = useCallback((next: boolean) => setTooltipOpen(!isEditing && next), [isEditing])
  const handleEdit = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => onEditCondition(role, field, node, event.currentTarget),
    [field, node, onEditCondition, role],
  )
  const handleRemove = useCallback(() => onRemoveCondition(role, node.id), [node.id, onRemoveCondition, role])

  return (
    <DraggableField
      source={source}
      label={name}
      className={cn(
        shelfChipClass.container,
        'bg-card ring-1 ring-black/[0.08] shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:bg-accent/70 hover:ring-black/[0.18] dark:bg-secondary/90 dark:ring-white/[0.1] dark:shadow-none dark:hover:bg-accent dark:hover:ring-white/[0.18]',
        isEditing && 'ring-ring/60 dark:ring-ring/60',
      )}
    >
      <Tooltip open={!isEditing && tooltipOpen} onOpenChange={handleTooltipOpenChange}>
        <TooltipTrigger asChild>
          <Button
            type='button'
            size='xs'
            variant='ghost'
            data-filter-id={node.id}
            className={`${shelfChipClass.trigger} max-w-64`}
            aria-haspopup='dialog'
            onClick={handleEdit}
          >
            <Filter aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' strokeWidth={1.6} />
            <span className='min-w-0 truncate'>{name}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent
          side='bottom'
          className='max-w-[min(40rem,calc(100vw-2rem))] px-3.5 py-2.5 text-left text-pretty'
        >
          <FilterExpressionPreview
            variant='tooltip'
            label={t(`sql_vq_${role}`)}
            value={rootGroup}
            fieldsById={fieldsById}
            highlightIds={highlightIds}
          />
        </TooltipContent>
      </Tooltip>
      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        className={shelfChipClass.removeButton}
        data-drag-action
        aria-label={t('sql_vq_remove', { name })}
        onClick={handleRemove}
      >
        <X className='size-3' strokeWidth={1.5} />
      </Button>
    </DraggableField>
  )
})

const ShelfFilterGroupItem = memo(function ShelfFilterGroupItem({
  role,
  node,
  fields,
  fieldsById,
  rootGroup,
  searchFilterValues,
  isOpen,
  onOpenGroup,
  onUpdateGroup,
  onRemoveGroup,
  onExpandGroup,
}: {
  role: FilterRole
  node: FilterTreeGroup
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  rootGroup: FilterTreeGroup
  searchFilterValues?: SearchFilterValues
  isOpen: boolean
  onOpenGroup: (id: string | undefined) => void
  onUpdateGroup: (role: FilterRole, id: string, nextGroup: FilterTreeGroup) => void
  onRemoveGroup: (role: FilterRole, id: string) => void
  onExpandGroup: (role: FilterRole, id: string, draftGroup: FilterTreeGroup) => void
}) {
  const { t } = useTranslation()
  const summary = useMemo(() => formatFilterGroupSummary(node, fieldsById, t), [node, fieldsById, t])
  const source = useMemo(() => ({ from: role, bindingId: node.id, fieldId: node.id }), [role, node.id])
  const highlightIds = useMemo(() => new Set([node.id]), [node.id])
  const roleLabel = t(`sql_vq_${role}`)
  const tooltipContent = useMemo(
    () => (
      <FilterExpressionPreview
        variant='tooltip'
        label={roleLabel}
        value={rootGroup}
        fieldsById={fieldsById}
        highlightIds={highlightIds}
      />
    ),
    [fieldsById, highlightIds, roleLabel, rootGroup],
  )
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => onOpenGroup(nextOpen ? node.id : undefined),
    [node.id, onOpenGroup],
  )
  const handleChange = useCallback(
    (nextGroup: FilterTreeGroup) => onUpdateGroup(role, node.id, nextGroup),
    [node.id, onUpdateGroup, role],
  )
  const handleRemove = useCallback(() => onRemoveGroup(role, node.id), [node.id, onRemoveGroup, role])
  const handleExpand = useCallback(
    (draftGroup: FilterTreeGroup) => onExpandGroup(role, node.id, draftGroup),
    [node.id, onExpandGroup, role],
  )

  return (
    <DraggableField
      source={source}
      label={`${node.op.toUpperCase()} · ${summary}`}
      className='inline-flex min-w-0 max-w-full'
    >
      <FilterGroupChip
        group={node}
        fields={fields}
        role={role}
        searchFilterValues={searchFilterValues}
        open={isOpen}
        onOpenChange={handleOpenChange}
        onChange={handleChange}
        onRemove={handleRemove}
        onEmptyClose={handleRemove}
        onExpandToDialog={handleExpand}
        tooltipContent={tooltipContent}
        tooltipSide='bottom'
      />
    </DraggableField>
  )
})

export const FilterShelf = memo(function FilterShelf({
  role,
  group,
  fields,
  fieldsById,
  searchFilterValues,
  openGroupId,
  activeConditionId,
  draftCondition,
  onDraftAnchor,
  configRef,
  onChange,
  onOpenFilterMenu,
  onEditCondition,
  onRemoveCondition,
  onAddGroup,
  onEditTree,
  onOpenGroup,
  onUpdateGroup,
  onRemoveGroup,
  onExpandGroup,
}: {
  role: FilterRole
  group: FilterTreeGroup
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  searchFilterValues?: SearchFilterValues
  openGroupId?: string
  activeConditionId?: string
  draftCondition?: { id: number; field: SourceField; before?: string }
  onDraftAnchor?: (el: HTMLElement | null) => void
  configRef: RefObject<QueryConfig>
  onChange: (edit: EditChart) => void
  onOpenFilterMenu: (target: FilterMenuTarget) => void
  onEditCondition: (role: FilterRole, field: SourceField, item: FilterNode, anchor: HTMLButtonElement) => void
  onRemoveCondition: (role: FilterRole, id: string) => void
  onAddGroup: (role: FilterRole, currentOp: FilterTreeGroup['op'], anchor: HTMLButtonElement) => void
  onEditTree: (role: FilterRole) => void
  onOpenGroup: (id: string | undefined) => void
  onUpdateGroup: (role: FilterRole, id: string, nextGroup: FilterTreeGroup) => void
  onRemoveGroup: (role: FilterRole, id: string) => void
  onExpandGroup: (role: FilterRole, id: string, draftGroup: FilterTreeGroup) => void
}) {
  const { t } = useTranslation()
  const shelfLabel = t(`sql_vq_${role}`)
  const handlePick = useCallback(
    (anchor: HTMLButtonElement) => onOpenFilterMenu({ kind: 'pick', role, anchor }),
    [onOpenFilterMenu, role],
  )
  const handleDrop = useCallback(
    (source: SourceDrag, before: string | undefined, anchor: HTMLButtonElement) => {
      const { bindingId } = source
      if (source.from === role && bindingId) {
        onChange((current) => moveFilter(current, role, bindingId, before))
        return
      }
      const field = fieldsById.get(source.fieldId)
      if (field && source.from !== role) {
        onOpenFilterMenu({
          kind: 'condition',
          edit: filterEditForDrop(configRef.current, role, field, source, before),
          anchor,
        })
      }
    },
    [configRef, fieldsById, onChange, onOpenFilterMenu, role],
  )
  const handleLogicChange = useCallback(
    (op: FilterTreeGroup['op']) => onChange((current) => setFilterLogic(current, role, op)),
    [onChange, role],
  )
  const handleAddGroupClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => onAddGroup(role, group.op, event.currentTarget),
    [group.op, onAddGroup, role],
  )
  const handleEditTreeClick = useCallback(() => onEditTree(role), [onEditTree, role])

  const draftChip = draftCondition ? (
    <span
      key={`draft-${draftCondition.id}`}
      ref={onDraftAnchor}
      data-slot='filter-draft-chip'
      className='inline-flex h-6 max-w-64 items-center gap-1 rounded-full bg-card px-2 text-xs font-normal text-foreground/90 ring-1 ring-ring/55 shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:bg-secondary dark:shadow-none'
    >
      <Filter aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' strokeWidth={1.6} />
      <span className='truncate'>{draftCondition.field.name}</span>
      <span aria-hidden className='text-[11px] text-muted-foreground'>
        …
      </span>
    </span>
  ) : null

  const draftBeforeIndex =
    draftCondition?.before !== undefined ? group.conditions.findIndex((c) => c.id === draftCondition.before) : -1

  return (
    <Shelf
      role={role}
      label={shelfLabel}
      labelSlot={
        <SimpleTooltip
          side='bottom'
          contentClassName={
            group.conditions.length > 0
              ? 'max-w-[min(40rem,calc(100vw-2rem))] px-3.5 py-2.5 text-left text-pretty'
              : undefined
          }
          content={
            group.conditions.length > 0 ? (
              <div className='space-y-1.5'>
                <div className='text-[11px] font-medium text-zinc-50'>
                  {t('sql_vq_edit_filter_tree', { shelf: shelfLabel })}
                </div>
                <FilterExpressionPreview variant='tooltip' value={group} fieldsById={fieldsById} />
              </div>
            ) : (
              t('sql_vq_edit_filter_tree', { shelf: shelfLabel })
            )
          }
        >
          <Button
            type='button'
            size='xs'
            variant='ghost'
            data-shelf-edit-tree={role}
            aria-label={t('sql_vq_edit_filter_tree', { shelf: shelfLabel })}
            aria-haspopup='dialog'
            onClick={handleEditTreeClick}
            className='group/shelf-edit -ml-1.5 h-6 max-w-[calc(100%+0.375rem)] justify-start gap-1 rounded-md border-0 px-1.5 has-[>svg]:px-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          >
            <span className='truncate'>{shelfLabel}</span>
            <SlidersHorizontal className='size-3 shrink-0 opacity-70 transition-opacity group-hover/shelf-edit:opacity-100' />
          </Button>
        </SimpleTooltip>
      }
      addLabel={t('sql_vq_add_filter')}
      fields={fields}
      onPick={handlePick}
      actions={
        <SimpleTooltip content={t('sql_vq_add_group')} side='top' disabled={fields.length === 0}>
          <ShelfIconButton
            data-shelf-add-group
            disabled={fields.length === 0}
            aria-label={`${shelfLabel} · ${t('sql_vq_add_group')}`}
            aria-haspopup='dialog'
            onClick={handleAddGroupClick}
          >
            <Braces className='size-3 shrink-0' />
          </ShelfIconButton>
        </SimpleTooltip>
      }
      onDrop={handleDrop}
    >
      <FilterLogicMenu label={shelfLabel} value={group.op} onChange={handleLogicChange} />
      {group.conditions.flatMap((node, index) => {
        const prefix = index === draftBeforeIndex && draftChip ? [draftChip] : []
        if (isFilterTreeGroup(node)) {
          return [
            ...prefix,
            <ShelfFilterGroupItem
              key={node.id}
              role={role}
              node={node}
              fields={fields}
              fieldsById={fieldsById}
              rootGroup={group}
              searchFilterValues={searchFilterValues}
              isOpen={openGroupId === node.id}
              onOpenGroup={onOpenGroup}
              onUpdateGroup={onUpdateGroup}
              onRemoveGroup={onRemoveGroup}
              onExpandGroup={onExpandGroup}
            />,
          ]
        }
        const field = fieldsById.get(node.field)
        if (!field) {
          return prefix
        }
        return [
          ...prefix,
          <ShelfFilterConditionItem
            key={node.id}
            role={role}
            node={node as FilterNode}
            field={field}
            fieldsById={fieldsById}
            rootGroup={group}
            isEditing={activeConditionId === node.id}
            onEditCondition={onEditCondition}
            onRemoveCondition={onRemoveCondition}
          />,
        ]
      })}
      {draftBeforeIndex === -1 && draftChip}
    </Shelf>
  )
})

export function useFilterOverlays({
  fields,
  getConfig,
  onChange,
  searchFilterValues,
}: {
  fields: SourceField[]
  getConfig: () => QueryConfig
  onChange: (edit: EditChart) => void
  searchFilterValues?: SearchFilterValues
}) {
  const [menu, setMenu] = useState<FilterMenuTarget & { id: number; closing?: true }>()
  const [draftAnchor, setDraftAnchor] = useState<HTMLElement | null>(null)
  const [openGroupId, setOpenGroupId] = useState<string>()
  const [newGroupPopover, setNewGroupPopover] = useState<{
    role: FilterRole
    anchor: HTMLButtonElement
    group: FilterTreeGroup
  }>()
  const [treeDialog, setTreeDialog] = useState<{ open: boolean; role: FilterRole; initialValue?: FilterTreeGroup }>()
  const nextMenuId = useRef(0)
  const newGroupPopoverRef = useRef(newGroupPopover)
  newGroupPopoverRef.current = newGroupPopover
  const getConfigRef = useRef(getConfig)
  getConfigRef.current = getConfig

  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  const openFilterMenu = useCallback((target: FilterMenuTarget) => {
    setMenu((current) =>
      current && !current.closing && current.anchor === target.anchor
        ? { ...current, closing: true }
        : { ...target, id: ++nextMenuId.current },
    )
  }, [])
  const closeFilterMenu = useCallback(
    () => setMenu((current) => (current ? { ...current, closing: true } : current)),
    [],
  )
  const finishFilterMenu = useCallback(() => setMenu((current) => (current?.closing ? undefined : current)), [])

  const searchMenuValues = useMemo<SearchFilterValues | undefined>(() => {
    if (!searchFilterValues || menu?.kind !== 'condition') {
      return searchFilterValues
    }
    const scope = filterValueScope(getConfigRef.current(), menu.edit)
    return scope ? (request, signal) => searchFilterValues({ ...request, scope }, signal) : searchFilterValues
  }, [menu, searchFilterValues])

  const handleOpenMeasureFilters = useCallback(
    (measure: Measure, anchor: HTMLButtonElement) => openFilterMenu({ kind: 'measure', measure, anchor }),
    [openFilterMenu],
  )
  const handleEditCondition = useCallback(
    (role: FilterRole, field: SourceField, item: FilterNode, anchor: HTMLButtonElement) =>
      openFilterMenu({ kind: 'condition', edit: { role, field, item }, anchor }),
    [openFilterMenu],
  )
  const handleRemoveCondition = useCallback(
    (role: FilterRole, id: string) => onChange((current) => withoutBinding(current, role, id)),
    [onChange],
  )
  const handleAddGroup = useCallback(
    (role: FilterRole, currentOp: FilterTreeGroup['op'], anchor: HTMLButtonElement) => {
      setOpenGroupId(undefined)
      setNewGroupPopover((current) =>
        current && current.anchor === anchor
          ? undefined
          : { role, anchor, group: createEmptyGroup(currentOp === 'and' ? 'or' : 'and') },
      )
    },
    [],
  )
  const handleEditTree = useCallback((role: FilterRole) => {
    setOpenGroupId(undefined)
    setNewGroupPopover(undefined)
    setTreeDialog({ open: true, role })
  }, [])
  const handleNewGroupOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) {
      setNewGroupPopover(undefined)
    }
  }, [])
  const handleNewGroupChange = useCallback(
    (nextGroup: FilterTreeGroup) => {
      const target = newGroupPopoverRef.current
      if (!target || nextGroup.conditions.length === 0) {
        return
      }
      const { role } = target
      onChange((current) => ({
        ...current,
        [role]: appendClauseToGroup(
          current[role],
          current[role].id,
          nextGroup as (typeof current)[typeof role]['conditions'][number],
        ),
      }))
    },
    [onChange],
  )
  const handleNewGroupExpand = useCallback((draftGroup: FilterTreeGroup) => {
    const target = newGroupPopoverRef.current
    if (!target) {
      return
    }
    const { role } = target
    const base = getConfigRef.current()[role]
    const merged = appendClauseToGroup(base, base.id, draftGroup as (typeof base)['conditions'][number])
    setNewGroupPopover(undefined)
    setTreeDialog({ open: true, role, initialValue: merged })
  }, [])
  const handleOpenGroup = useCallback((id: string | undefined) => {
    if (id !== undefined) {
      setNewGroupPopover(undefined)
    }
    setOpenGroupId(id)
  }, [])
  const handleUpdateGroup = useCallback(
    (role: FilterRole, id: string, nextGroup: FilterTreeGroup) => {
      if (nextGroup.conditions.length === 0) {
        onChange((current) => withoutBinding(current, role, id))
        return
      }
      onChange((current) => ({
        ...current,
        [role]: replaceGroupInTree(current[role], id, nextGroup as (typeof current)[typeof role]),
      }))
    },
    [onChange],
  )
  const handleRemoveGroup = useCallback(
    (role: FilterRole, id: string) => {
      setOpenGroupId((current) => (current === id ? undefined : current))
      onChange((current) => withoutBinding(current, role, id))
    },
    [onChange],
  )
  const handleExpandGroup = useCallback((role: FilterRole, id: string, draftGroup: FilterTreeGroup) => {
    const base = getConfigRef.current()[role]
    const merged = replaceGroupInTree(base, id, draftGroup as typeof base)
    setTreeDialog({ open: true, role, initialValue: merged })
  }, [])

  const whereDraftCondition = useMemo(
    () =>
      menu && !menu.closing && menu.kind === 'condition' && !menu.edit.item && menu.edit.role === 'whereFilter'
        ? { id: menu.id, field: menu.edit.field, before: menu.edit.before }
        : undefined,
    [menu],
  )
  const havingDraftCondition = useMemo(
    () =>
      menu && !menu.closing && menu.kind === 'condition' && !menu.edit.item && menu.edit.role === 'havingFilter'
        ? { id: menu.id, field: menu.edit.field, before: menu.edit.before }
        : undefined,
    [menu],
  )

  const activeCondition = useMemo(
    () =>
      menu && !menu.closing && menu.kind === 'condition' && menu.edit.item
        ? { role: menu.edit.role, id: menu.edit.item.id }
        : undefined,
    [menu],
  )

  return {
    fieldsById,
    menu,
    setMenu,
    draftAnchor,
    setDraftAnchor,
    openGroupId,
    activeCondition,
    newGroupPopover,
    treeDialog,
    setTreeDialog,
    searchMenuValues,
    whereDraftCondition,
    havingDraftCondition,
    openFilterMenu,
    closeFilterMenu,
    finishFilterMenu,
    handleOpenMeasureFilters,
    handleEditCondition,
    handleRemoveCondition,
    handleAddGroup,
    handleEditTree,
    handleNewGroupOpenChange,
    handleNewGroupChange,
    handleNewGroupExpand,
    handleOpenGroup,
    handleUpdateGroup,
    handleRemoveGroup,
    handleExpandGroup,
  }
}

export const FilterOverlays = memo(function FilterOverlays({
  fields,
  getConfig,
  onChange,
  searchFilterValues,
  state,
}: {
  fields: SourceField[]
  getConfig: () => QueryConfig
  onChange: (edit: EditChart) => void
  searchFilterValues?: SearchFilterValues
  state: ReturnType<typeof useFilterOverlays>
}) {
  const {
    menu,
    setMenu,
    draftAnchor,
    newGroupPopover,
    treeDialog,
    setTreeDialog,
    searchMenuValues,
    closeFilterMenu,
    finishFilterMenu,
    handleNewGroupOpenChange,
    handleNewGroupChange,
    handleNewGroupExpand,
  } = state

  return (
    <>
      {menu && (
        <FilterMenu
          key={menu.id}
          menu={menu}
          anchor={menu.kind === 'condition' && !menu.edit.item ? draftAnchor : undefined}
          open={!menu.closing}
          onClosed={finishFilterMenu}
          fields={fields}
          searchFilterValues={searchMenuValues}
          onPick={(edit) =>
            setMenu({
              kind: 'condition',
              id: menu.id,
              anchor: menu.anchor,
              edit,
            })
          }
          onClose={closeFilterMenu}
          onSave={(edit, node) => {
            onChange((current) => saveFilter(current, edit, node))
            closeFilterMenu()
          }}
          onSaveMeasure={(measure, where) => {
            onChange((current) => updateBinding(current, 'measures', measure.id, { where }))
            closeFilterMenu()
          }}
        />
      )}
      {newGroupPopover && (
        <FilterGroupPopover
          key={newGroupPopover.group.id}
          open
          anchor={newGroupPopover.anchor}
          group={newGroupPopover.group}
          fields={fields}
          role={newGroupPopover.role}
          searchFilterValues={searchFilterValues}
          onOpenChange={handleNewGroupOpenChange}
          onChange={handleNewGroupChange}
          onExpandToDialog={handleNewGroupExpand}
        />
      )}
      {treeDialog && (
        <FilterTreeDialog
          open={treeDialog.open}
          onOpenChange={(nextOpen) => {
            setTreeDialog((current) => (current ? { ...current, open: nextOpen } : current))
          }}
          value={treeDialog.initialValue ?? getConfig()[treeDialog.role]}
          onApply={(nextGroup) =>
            onChange((current) => ({
              ...current,
              [treeDialog.role]: nextGroup,
            }))
          }
          fields={fields}
          role={treeDialog.role}
          searchFilterValues={searchFilterValues}
        />
      )}
    </>
  )
})

interface Props {
  fields: SourceField[]
  config: QueryConfig
  onChange: (edit: EditChart) => void
  searchFilterValues?: SearchFilterValues
}

export const QueryShelves = memo(function QueryShelves({ fields, config, onChange, searchFilterValues }: Props) {
  const { t } = useTranslation()
  const configRef = useRef(config)
  configRef.current = config
  const getConfig = useCallback(() => configRef.current, [])
  const overlays = useFilterOverlays({ fields, getConfig, onChange, searchFilterValues })

  const whereOpenGroupId = useMemo(
    () =>
      overlays.openGroupId && config.whereFilter.conditions.some((c) => c.id === overlays.openGroupId)
        ? overlays.openGroupId
        : undefined,
    [overlays.openGroupId, config.whereFilter.conditions],
  )
  const havingOpenGroupId = useMemo(
    () =>
      overlays.openGroupId && config.havingFilter.conditions.some((c) => c.id === overlays.openGroupId)
        ? overlays.openGroupId
        : undefined,
    [overlays.openGroupId, config.havingFilter.conditions],
  )

  return (
    <div className='min-w-0'>
      <BindingShelf
        role='dimensions'
        items={config.dimensions}
        fields={fields}
        fieldsById={overlays.fieldsById}
        queryMode={config.queryMode}
        configRef={configRef}
        onChange={onChange}
        onOpenMeasureFilters={overlays.handleOpenMeasureFilters}
      />
      <BindingShelf
        role='measures'
        items={config.measures}
        fields={fields}
        fieldsById={overlays.fieldsById}
        queryMode={config.queryMode}
        configRef={configRef}
        onChange={onChange}
        onOpenMeasureFilters={overlays.handleOpenMeasureFilters}
      />
      <FilterShelf
        role='whereFilter'
        group={config.whereFilter}
        fields={fields}
        fieldsById={overlays.fieldsById}
        searchFilterValues={searchFilterValues}
        openGroupId={whereOpenGroupId}
        activeConditionId={overlays.activeCondition?.role === 'whereFilter' ? overlays.activeCondition.id : undefined}
        draftCondition={overlays.whereDraftCondition}
        onDraftAnchor={overlays.setDraftAnchor}
        configRef={configRef}
        onChange={onChange}
        onOpenFilterMenu={overlays.openFilterMenu}
        onEditCondition={overlays.handleEditCondition}
        onRemoveCondition={overlays.handleRemoveCondition}
        onAddGroup={overlays.handleAddGroup}
        onEditTree={overlays.handleEditTree}
        onOpenGroup={overlays.handleOpenGroup}
        onUpdateGroup={overlays.handleUpdateGroup}
        onRemoveGroup={overlays.handleRemoveGroup}
        onExpandGroup={overlays.handleExpandGroup}
      />
      {config.queryMode === 'aggregate' && (
        <FilterShelf
          role='havingFilter'
          group={config.havingFilter}
          fields={fields}
          fieldsById={overlays.fieldsById}
          searchFilterValues={searchFilterValues}
          openGroupId={havingOpenGroupId}
          activeConditionId={
            overlays.activeCondition?.role === 'havingFilter' ? overlays.activeCondition.id : undefined
          }
          draftCondition={overlays.havingDraftCondition}
          onDraftAnchor={overlays.setDraftAnchor}
          configRef={configRef}
          onChange={onChange}
          onOpenFilterMenu={overlays.openFilterMenu}
          onEditCondition={overlays.handleEditCondition}
          onRemoveCondition={overlays.handleRemoveCondition}
          onAddGroup={overlays.handleAddGroup}
          onEditTree={overlays.handleEditTree}
          onOpenGroup={overlays.handleOpenGroup}
          onUpdateGroup={overlays.handleUpdateGroup}
          onRemoveGroup={overlays.handleRemoveGroup}
          onExpandGroup={overlays.handleExpandGroup}
        />
      )}
      {config.calculations.length > 0 && (
        <div className='flex flex-wrap items-center gap-1 py-1'>
          {config.calculations.map((node) => (
            <div key={node.id} className={`${shelfChipClass.container} gap-1 pl-2 text-xs ${fieldTone.measures.chip}`}>
              <span aria-hidden='true' className={`shrink-0 font-serif italic ${fieldTone.measures.ink}`}>
                ƒx
              </span>
              <span className='min-w-0 truncate' title={node.alias}>
                {node.alias}
              </span>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className={shelfChipClass.removeButton}
                aria-label={t('sql_vq_remove', { name: node.alias })}
                onClick={() => onChange((current) => withoutBinding(current, 'calculations', node.id))}
              >
                <X className='size-3' strokeWidth={1.5} />
              </Button>
            </div>
          ))}
        </div>
      )}
      <FilterOverlays
        fields={fields}
        getConfig={getConfig}
        onChange={onChange}
        searchFilterValues={searchFilterValues}
        state={overlays}
      />
    </div>
  )
})
