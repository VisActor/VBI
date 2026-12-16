import { Braces, SlidersHorizontal, X } from 'lucide-react'
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type RefObject,
} from 'react'

import type { EditChart } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import {
  FilterGroupChip,
  FilterGroupPopover,
  appendClauseToGroup,
  createEmptyGroup,
  formatFilterGroupSummary,
  isFilterTreeGroup,
  replaceGroupInTree,
  type FilterTreeGroup,
} from '../filter-tree'
import { useTranslation } from '../i18n'
import type { QueryConfig, SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { BindingMenu } from './BindingMenu'
import { FieldIcon, fieldTone } from './FieldIcon'
import { FilterLogicMenu } from './FilterLogicMenu'
import type { FilterMenuTarget } from './FilterMenu'
import { Shelf } from './Shelf'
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
import styles from './shelfChip.module.css'

const loadFilterMenu = () => import('./FilterMenu').then((mod) => ({ default: mod.FilterMenu }))
const FilterMenu = lazy(loadFilterMenu)

const loadFilterTreeDialog = () =>
  import('../filter-tree/FilterTreeDialog').then((mod) => ({ default: mod.FilterTreeDialog }))
const FilterTreeDialog = lazy(loadFilterTreeDialog)

export function prefetchFilterTreeDialog() {
  void loadFilterTreeDialog().catch(() => {})
}

export function updateChipRoom(event: FocusEvent | PointerEvent) {
  const chip = (event.target as HTMLElement).closest<HTMLElement>(`.${styles.chip}`)
  const row = chip?.parentElement
  if (!chip || !row || (event.relatedTarget instanceof Node && chip.contains(event.relatedTarget))) {
    return
  }
  if (event.type === 'pointerout' || event.type === 'blur') {
    const stillActive = event.type === 'pointerout' ? ':has(:focus-visible)' : ':hover'
    if (!chip.matches(stillActive)) {
      chip.style.removeProperty('--chip-row-room')
    }
    return
  }
  if ('buttons' in event && (event.pointerType === 'touch' || event.buttons !== 0)) {
    return
  }
  const rowEnd = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight)
  chip.style.setProperty('--chip-row-room', `${Math.max(0, rowEnd - chip.getBoundingClientRect().left)}px`)
}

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
  onEditCondition,
  onRemoveCondition,
}: {
  role: FilterRole
  node: FilterNode
  field: SourceField
  onEditCondition: (role: FilterRole, field: SourceField, item: FilterNode, anchor: HTMLButtonElement) => void
  onRemoveCondition: (role: FilterRole, id: string) => void
}) {
  const { t } = useTranslation()
  const name = useMemo(() => filterLabel(node, field, t), [node, field, t])
  const source = useMemo(() => ({ from: role, bindingId: node.id, fieldId: field.id }), [role, node.id, field.id])
  const handleEdit = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => onEditCondition(role, field, node, event.currentTarget),
    [field, node, onEditCondition, role],
  )
  const handleRemove = useCallback(() => onRemoveCondition(role, node.id), [node.id, onRemoveCondition, role])

  return (
    <DraggableField
      source={source}
      label={name}
      className={`${styles.chip} inline-flex max-w-full items-center rounded-full bg-muted px-0.5`}
    >
      <Button
        type='button'
        size='xs'
        variant='ghost'
        className={`${styles.trigger} h-6 min-w-0 max-w-64 shrink gap-1 rounded-full px-1.5 font-normal`}
        title={name}
        aria-haspopup='dialog'
        onClick={handleEdit}
      >
        <FieldIcon field={field} role={role === 'havingFilter' ? 'measures' : undefined} />
        <span className='truncate'>{name}</span>
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        className={`${styles.removeAction} size-5 rounded-full text-muted-foreground`}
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
    <DraggableField source={source} label={`${node.op.toUpperCase()} · ${summary}`} className='inline-flex max-w-full'>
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
      className='inline-flex h-6 max-w-64 items-center gap-1 rounded-full bg-muted/85 px-2 text-xs font-normal text-foreground/90 ring-1 ring-ring/45'
    >
      <FieldIcon field={draftCondition.field} role={role === 'havingFilter' ? 'measures' : undefined} />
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
      addLabel={t('sql_vq_add_filter')}
      fields={fields}
      onPick={handlePick}
      actions={
        <SimpleTooltip content={t('sql_vq_add_group')} side='top' disabled={fields.length === 0}>
          <Button
            type='button'
            size='icon-sm'
            variant='ghost'
            data-shelf-add-group
            disabled={fields.length === 0}
            aria-label={`${shelfLabel} · ${t('sql_vq_add_group')}`}
            aria-haspopup='dialog'
            onClick={handleAddGroupClick}
            className='size-6 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground'
          >
            <Braces className='size-3 shrink-0' />
          </Button>
        </SimpleTooltip>
      }
      trailing={
        <SimpleTooltip content={t('sql_vq_edit_filter_tree', { shelf: shelfLabel })} side='top'>
          <Button
            type='button'
            size='icon-sm'
            variant='ghost'
            data-shelf-edit-tree={role}
            aria-label={t('sql_vq_edit_filter_tree', { shelf: shelfLabel })}
            onPointerEnter={prefetchFilterTreeDialog}
            onFocus={prefetchFilterTreeDialog}
            onClick={handleEditTreeClick}
            className='size-6 text-muted-foreground hover:text-foreground'
          >
            <SlidersHorizontal className='size-3.5 shrink-0' />
          </Button>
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
  const [treeDialog, setTreeDialog] = useState<{ role: FilterRole; initialValue?: FilterTreeGroup }>()
  const nextMenuId = useRef(0)
  const newGroupPopoverRef = useRef(newGroupPopover)
  newGroupPopoverRef.current = newGroupPopover
  const getConfigRef = useRef(getConfig)
  getConfigRef.current = getConfig

  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  const openFilterMenu = useCallback((target: FilterMenuTarget) => {
    setMenu({ ...target, id: ++nextMenuId.current })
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
      setNewGroupPopover({ role, anchor, group: createEmptyGroup(currentOp === 'and' ? 'or' : 'and') })
    },
    [],
  )
  const handleEditTree = useCallback((role: FilterRole) => {
    setOpenGroupId(undefined)
    setNewGroupPopover(undefined)
    setTreeDialog({ role })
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
    setTreeDialog({ role, initialValue: merged })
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
    setTreeDialog({ role, initialValue: merged })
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

  return {
    fieldsById,
    menu,
    setMenu,
    draftAnchor,
    setDraftAnchor,
    openGroupId,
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
  const { t } = useTranslation()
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
        <Suspense
          fallback={
            <span role='status' className='px-3 text-xs text-muted-foreground'>
              {t('sql_vq_preparing')}
            </span>
          }
        >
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
        </Suspense>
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
        <Suspense fallback={null}>
          <FilterTreeDialog
            open
            onOpenChange={(nextOpen) => {
              if (!nextOpen) {
                setTreeDialog(undefined)
              }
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
        </Suspense>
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
    <div
      className='min-w-0'
      onPointerOverCapture={updateChipRoom}
      onPointerOutCapture={updateChipRoom}
      onFocusCapture={updateChipRoom}
      onBlurCapture={updateChipRoom}
    >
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
            <div
              key={node.id}
              className={`${styles.chip} ${styles.calculation} inline-flex max-w-full items-center gap-1 rounded-full pl-2 pr-0.5 text-xs ${fieldTone.measures.chip}`}
            >
              <span aria-hidden='true' className={`font-serif italic ${fieldTone.measures.ink}`}>
                ƒx
              </span>
              <span className='truncate' title={node.alias}>
                {node.alias}
              </span>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className={`${styles.removeAction} size-5 rounded-full text-muted-foreground`}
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
