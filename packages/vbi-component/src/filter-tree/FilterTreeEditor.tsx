import { Braces, GripVertical, Plus } from 'lucide-react'
import { memo, useCallback, useMemo, useRef, useState, type DragEvent } from 'react'

import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { FieldPicker } from '../visual-query/FieldList'
import type { FilterRole } from '../visual-query/model'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FilterConditionRow } from './FilterConditionRow'
import { FilterExpressionPreview } from './FilterExpressionPreview'
import { FilterLogicRail } from './FilterLogicRail'
import {
  appendClauseToGroup,
  createConditionForField,
  createDefaultCondition,
  createEmptyGroup,
  type FilterTreeDropTarget,
  type FilterTreeGroup,
  type FilterTreeLeaf,
  isFilterTreeGroup,
  moveClauseInTree,
  removeClauseFromTree,
  toggleGroupOp,
  unwrapGroupInTree,
  updateConditionInTree,
} from './tree-model'

export interface FilterTreeEditorProps<TGroup extends FilterTreeGroup = FilterTreeGroup> {
  value: TGroup
  onChange: (next: TGroup) => void
  fields: SourceField[]
  role?: FilterRole
  searchFilterValues?: SearchFilterValues
  draggable?: boolean
  compact?: boolean
  /** Allow adding, removing, or ungrouping clauses (defaults to true). */
  allowAddRemove?: boolean
  maxDepth?: number
  showExpression?: boolean
  className?: string
}

interface TreeBranchProps<TGroup extends FilterTreeGroup> {
  group: TGroup
  depth: number
  maxDepth: number
  role: FilterRole
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  searchFilterValues?: SearchFilterValues
  draggable: boolean
  compact: boolean
  allowAddRemove: boolean
  draggingId?: string
  dropTarget?: FilterTreeDropTarget
  onToggleGroup: (groupId?: string) => void
  onAddCondition: (groupId: string, field?: SourceField) => void
  onAddSubGroup: (groupId: string, currentOp: TGroup['op']) => void
  onUnwrapGroup: (groupId: string) => void
  onUpdateCondition: (nextNode: FilterTreeLeaf) => void
  onRemoveClause: (id: string) => void
  onDragStartNode: (event: DragEvent<HTMLElement>, nodeId: string) => void
  onRowDragOver: (event: DragEvent<HTMLDivElement>, targetId: string) => void
  onRowDrop: (event: DragEvent<HTMLDivElement>, targetId: string) => void
  onGroupDragOver: (event: DragEvent<HTMLDivElement>, groupId: string) => void
  onGroupDrop: (event: DragEvent<HTMLDivElement>, groupId: string) => void
  onClearDrop: () => void
  onDragEndNode: () => void
}

function FilterTreeBranchImpl<TGroup extends FilterTreeGroup>({
  group,
  depth,
  maxDepth,
  role,
  fields,
  fieldsById,
  searchFilterValues,
  draggable,
  compact,
  allowAddRemove,
  draggingId,
  dropTarget,
  onToggleGroup,
  onAddCondition,
  onAddSubGroup,
  onUnwrapGroup,
  onUpdateCondition,
  onRemoveClause,
  onDragStartNode,
  onRowDragOver,
  onRowDrop,
  onGroupDragOver,
  onGroupDrop,
  onClearDrop,
  onDragEndNode,
}: TreeBranchProps<TGroup>) {
  const { t } = useTranslation()
  const [allowGroupDrag, setAllowGroupDrag] = useState(false)
  const isRoot = depth === 0
  const isGroupDropTarget = dropTarget?.kind === 'into' && dropTarget.groupId === group.id
  const canNest = depth < maxDepth
  const footerIndent = draggable ? 'pl-[70px]' : 'pl-[54px]'
  const hasTallBracket =
    group.conditions.length >= 2 || (group.conditions.length === 1 && isFilterTreeGroup(group.conditions[0]))

  const branchContent = (
    <div
      data-slot='filter-tree-group'
      data-group-id={group.id}
      data-depth={depth}
      onDragOver={draggable ? (event) => onGroupDragOver(event, group.id) : undefined}
      onDragLeave={draggable ? onClearDrop : undefined}
      onDrop={draggable ? (event) => onGroupDrop(event, group.id) : undefined}
      className={cn(
        'group/branch rounded-lg transition-[background-color,border-color,box-shadow]',
        !isRoot &&
          (depth % 2 === 1
            ? 'border border-border/55 bg-muted/40 py-2.5 pr-2 pl-1.5 hover:border-foreground/20 hover:bg-muted/80 hover:shadow-2xs'
            : 'border border-border/60 bg-background/85 py-2.5 pr-2 pl-1.5 hover:border-foreground/20 hover:bg-muted/55 hover:shadow-2xs'),
        isGroupDropTarget && 'border-ring bg-muted/70 outline-1 outline-dashed outline-ring',
        draggingId === group.id && 'opacity-40',
      )}
    >
      <div className='flex items-stretch gap-1.5'>
        <FilterLogicRail
          op={group.op}
          multi={hasTallBracket}
          compact={compact}
          groupId={group.id}
          onToggle={onToggleGroup}
        />
        <div className='min-w-0 flex-1 space-y-2'>
          {group.conditions.length === 0 ? (
            <div className='rounded-md border border-dashed border-border/80 px-3 py-2 text-xs text-muted-foreground'>
              {t('sql_vq_filter_empty_hint')}
            </div>
          ) : (
            group.conditions.map((child) => {
              if (isFilterTreeGroup(child)) {
                return (
                  <FilterTreeBranch
                    key={child.id}
                    group={child as TGroup}
                    depth={depth + 1}
                    maxDepth={maxDepth}
                    role={role}
                    fields={fields}
                    fieldsById={fieldsById}
                    searchFilterValues={searchFilterValues}
                    draggable={draggable}
                    compact={compact}
                    allowAddRemove={allowAddRemove}
                    draggingId={draggingId}
                    dropTarget={dropTarget}
                    onToggleGroup={onToggleGroup}
                    onAddCondition={onAddCondition}
                    onAddSubGroup={onAddSubGroup}
                    onUnwrapGroup={onUnwrapGroup}
                    onUpdateCondition={onUpdateCondition}
                    onRemoveClause={onRemoveClause}
                    onDragStartNode={onDragStartNode}
                    onRowDragOver={onRowDragOver}
                    onRowDrop={onRowDrop}
                    onGroupDragOver={onGroupDragOver}
                    onGroupDrop={onGroupDrop}
                    onClearDrop={onClearDrop}
                    onDragEndNode={onDragEndNode}
                  />
                )
              }
              const rowDropPosition =
                dropTarget && dropTarget.kind !== 'into' && dropTarget.targetId === child.id
                  ? dropTarget.kind
                  : undefined
              return (
                <FilterConditionRow
                  key={child.id}
                  node={child as FilterTreeLeaf}
                  role={role}
                  fields={fields}
                  fieldsById={fieldsById}
                  searchFilterValues={searchFilterValues}
                  compact={compact}
                  draggable={draggable}
                  isDragging={draggingId === child.id}
                  dropPosition={rowDropPosition}
                  onChange={onUpdateCondition}
                  onRemove={allowAddRemove ? onRemoveClause : undefined}
                  onDragStart={draggable ? onDragStartNode : undefined}
                  onDragOver={draggable ? onRowDragOver : undefined}
                  onDragLeave={draggable ? onClearDrop : undefined}
                  onDrop={draggable ? onRowDrop : undefined}
                  onDragEnd={draggable ? onDragEndNode : undefined}
                />
              )
            })
          )}
        </div>
      </div>

      {allowAddRemove && (
        <div className={cn('flex flex-wrap items-center gap-1 pt-1.5', footerIndent)}>
          {fields.length > 0 ? (
            <FieldPicker
              fields={fields}
              autoFocus
              tooltip={t('sql_vq_add_filter')}
              onChoose={(field) => onAddCondition(group.id, field)}
              trigger={
                <Button
                  type='button'
                  variant='ghost'
                  size='xs'
                  className='h-6 gap-1 px-1.5 text-xs font-normal text-muted-foreground hover:text-foreground'
                >
                  <Plus className='size-3' />
                  <span>{t('sql_vq_add_condition')}</span>
                </Button>
              }
            />
          ) : (
            <Button
              type='button'
              variant='ghost'
              size='xs'
              disabled
              className='h-6 gap-1 px-1.5 text-xs font-normal text-muted-foreground'
            >
              <Plus className='size-3' />
              <span>{t('sql_vq_add_condition')}</span>
            </Button>
          )}
          {canNest && (
            <SimpleTooltip content={t('sql_vq_add_group')} side='top' disabled={fields.length === 0}>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                disabled={fields.length === 0}
                onClick={() => onAddSubGroup(group.id, group.op)}
                className='h-6 gap-1 px-1.5 text-xs font-normal text-muted-foreground hover:text-foreground'
              >
                <Braces className='size-3' />
                <span>{t('sql_vq_add_subgroup')}</span>
              </Button>
            </SimpleTooltip>
          )}
          {!isRoot && (
            <div className='ml-auto flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/branch:opacity-100'>
              {draggable && (
                <span
                  role='presentation'
                  title={t('sql_vq_drag_clause')}
                  onPointerDown={() => setAllowGroupDrag(true)}
                  onPointerUp={() => setAllowGroupDrag(false)}
                  className='inline-flex h-6 w-5 cursor-grab items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:cursor-grabbing'
                >
                  <GripVertical className='size-3.5' strokeWidth={1.75} />
                </span>
              )}
              <Button
                type='button'
                variant='ghost'
                size='xs'
                onClick={() => onUnwrapGroup(group.id)}
                className='h-6 px-1.5 text-[11.5px] font-normal text-muted-foreground hover:text-foreground'
              >
                {t('sql_vq_ungroup')}
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                onClick={() => onRemoveClause(group.id)}
                className='h-6 px-1.5 text-[11.5px] font-normal text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20'
              >
                {t('sql_vq_delete_group')}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )

  if (isRoot || !draggable) {
    return branchContent
  }

  return (
    <div
      draggable={allowGroupDrag}
      onDragStart={(event) => onDragStartNode(event, group.id)}
      onDragEnd={() => {
        setAllowGroupDrag(false)
        onDragEndNode()
      }}
    >
      {branchContent}
    </div>
  )
}

const FilterTreeBranch = memo(FilterTreeBranchImpl) as typeof FilterTreeBranchImpl

function FilterTreeEditorImpl<TGroup extends FilterTreeGroup = FilterTreeGroup>({
  value,
  onChange,
  fields,
  role = 'whereFilter',
  searchFilterValues,
  draggable = false,
  compact = false,
  allowAddRemove = true,
  maxDepth = 4,
  showExpression = false,
  className,
}: FilterTreeEditorProps<TGroup>) {
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])
  const [draggingId, setDraggingId] = useState<string>()
  const [dropTarget, setDropTarget] = useState<FilterTreeDropTarget>()

  // Stable refs keep row callbacks referentially stable so memoized sibling rows do not re-render
  const latestRef = useRef({ value, onChange, fields, role, draggingId })
  latestRef.current = { value, onChange, fields, role, draggingId }

  const handleToggleGroup = useCallback((groupId?: string) => {
    const { value: current, onChange: emit } = latestRef.current
    emit(toggleGroupOp(current, groupId ?? current.id))
  }, [])

  const handleAddCondition = useCallback((groupId: string, field?: SourceField) => {
    const { value: current, onChange: emit, role: activeRole, fields: activeFields } = latestRef.current
    const created = field
      ? createConditionForField(activeRole, field)
      : createDefaultCondition(activeRole, activeFields)
    if (created) {
      emit(appendClauseToGroup(current, groupId, created as TGroup['conditions'][number]))
    }
  }, [])

  const handleAddSubGroup = useCallback((groupId: string, currentOp: TGroup['op']) => {
    const { value: current, onChange: emit, role: activeRole, fields: activeFields } = latestRef.current
    const seed = createDefaultCondition(activeRole, activeFields)
    const nextOp = currentOp === 'and' ? 'or' : 'and'
    const subGroup = createEmptyGroup<TGroup>(nextOp, (seed ? [seed] : []) as unknown as TGroup['conditions'])
    emit(appendClauseToGroup(current, groupId, subGroup as TGroup['conditions'][number]))
  }, [])

  const handleUnwrapGroup = useCallback((groupId: string) => {
    const { value: current, onChange: emit } = latestRef.current
    emit(unwrapGroupInTree(current, groupId))
  }, [])

  const handleUpdateCondition = useCallback((nextNode: FilterTreeLeaf) => {
    const { value: current, onChange: emit } = latestRef.current
    emit(updateConditionInTree(current, nextNode.id, nextNode))
  }, [])

  const handleRemoveClause = useCallback((id: string) => {
    const { value: current, onChange: emit } = latestRef.current
    emit(removeClauseFromTree(current, id))
  }, [])

  const handleDragStartNode = useCallback((event: DragEvent<HTMLElement>, nodeId: string) => {
    event.stopPropagation()
    setDraggingId(nodeId)
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', nodeId)
    }
  }, [])

  const handleRowDragOver = useCallback((event: DragEvent<HTMLDivElement>, targetId: string) => {
    const activeId = latestRef.current.draggingId || event.dataTransfer?.getData('text/plain') || undefined
    if (!activeId || activeId === targetId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    const position: 'before' | 'after' = event.clientY > rect.top + rect.height / 2 ? 'after' : 'before'
    setDropTarget((current) =>
      current && current.kind === position && current.targetId === targetId ? current : { kind: position, targetId },
    )
  }, [])

  const handleRowDrop = useCallback((event: DragEvent<HTMLDivElement>, targetId: string) => {
    const { value: current, onChange: emit, draggingId: active } = latestRef.current
    const activeId = active || event.dataTransfer?.getData('text/plain') || undefined
    if (!activeId || activeId === targetId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    const position: 'before' | 'after' = event.clientY > rect.top + rect.height / 2 ? 'after' : 'before'
    const next = moveClauseInTree(current, activeId, { kind: position, targetId })
    if (next !== current) {
      emit(next)
    }
    setDraggingId(undefined)
    setDropTarget(undefined)
  }, [])

  const handleGroupDragOver = useCallback((event: DragEvent<HTMLDivElement>, groupId: string) => {
    const activeId = latestRef.current.draggingId || event.dataTransfer?.getData('text/plain') || undefined
    if (!activeId || activeId === groupId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    setDropTarget((current) =>
      current && current.kind === 'into' && current.groupId === groupId ? current : { kind: 'into', groupId },
    )
  }, [])

  const handleGroupDrop = useCallback((event: DragEvent<HTMLDivElement>, groupId: string) => {
    const { value: current, onChange: emit, draggingId: active } = latestRef.current
    const activeId = active || event.dataTransfer?.getData('text/plain') || undefined
    if (!activeId || activeId === groupId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const next = moveClauseInTree(current, activeId, { kind: 'into', groupId })
    if (next !== current) {
      emit(next)
    }
    setDraggingId(undefined)
    setDropTarget(undefined)
  }, [])

  const handleClearDrop = useCallback(() => setDropTarget(undefined), [])

  const handleDragEndNode = useCallback(() => {
    setDraggingId(undefined)
    setDropTarget(undefined)
  }, [])

  return (
    <div data-slot='filter-tree-editor' className={cn('min-w-0 space-y-3', className)}>
      <FilterTreeBranch
        group={value}
        depth={0}
        maxDepth={maxDepth}
        role={role}
        fields={fields}
        fieldsById={fieldsById}
        searchFilterValues={searchFilterValues}
        draggable={draggable}
        compact={compact}
        allowAddRemove={allowAddRemove}
        draggingId={draggingId}
        dropTarget={dropTarget}
        onToggleGroup={handleToggleGroup}
        onAddCondition={handleAddCondition}
        onAddSubGroup={handleAddSubGroup}
        onUnwrapGroup={handleUnwrapGroup}
        onUpdateCondition={handleUpdateCondition}
        onRemoveClause={handleRemoveClause}
        onDragStartNode={handleDragStartNode}
        onRowDragOver={handleRowDragOver}
        onRowDrop={handleRowDrop}
        onGroupDragOver={handleGroupDragOver}
        onGroupDrop={handleGroupDrop}
        onClearDrop={handleClearDrop}
        onDragEndNode={handleDragEndNode}
      />

      {showExpression && <FilterExpressionPreview value={value} fieldsById={fieldsById} />}
    </div>
  )
}

export const FilterTreeEditor = memo(FilterTreeEditorImpl) as typeof FilterTreeEditorImpl
