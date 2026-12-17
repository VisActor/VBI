import { ChevronDown, GripVertical, X } from 'lucide-react'
import { Fragment, memo, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'

import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '../components/ui/select'
import { FieldIcon } from '../visual-query/FieldIcon'
import { FieldPicker } from '../visual-query/FieldList'
import { FilterMultiSelect } from '../visual-query/FilterMultiSelect'
import {
  type FilterConditionDraft,
  initialFilterCondition,
  resolveFilterCondition,
  selectFilterOperator,
} from '../visual-query/filter-condition'
import { filterOperatorLabelKey } from '../visual-query/filter-labels'
import { type FilterEdit, type FilterNode, timeUnits } from '../visual-query/filter-model'
import { aggregates, type FilterRole } from '../visual-query/model'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import type { FilterTreeLeaf } from './tree-model'

export interface FilterConditionRowProps {
  node: FilterTreeLeaf
  role: FilterRole
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  searchFilterValues?: SearchFilterValues
  compact?: boolean
  draggable?: boolean
  dropPosition?: 'before' | 'after'
  isDragging?: boolean
  onChange: (nextNode: FilterTreeLeaf) => void
  onRemove?: (nodeId: string) => void
  onDragStart?: (event: DragEvent<HTMLDivElement>, nodeId: string) => void
  onDragOver?: (event: DragEvent<HTMLDivElement>, nodeId: string) => void
  onDragLeave?: () => void
  onDrop?: (event: DragEvent<HTMLDivElement>, nodeId: string) => void
  onDragEnd?: () => void
}

function buildConditionNode(node: FilterTreeLeaf, edit: FilterEdit, draft: FilterConditionDraft): FilterTreeLeaf {
  const resolved = resolveFilterCondition(edit, draft)
  if (resolved.condition) {
    return { ...resolved.condition, id: node.id } as FilterTreeLeaf
  }
  if (edit.role === 'havingFilter') {
    return {
      id: node.id,
      field: edit.field.id,
      aggregate: draft.aggregate,
      op: draft.operator,
      value: draft.raw,
    } as FilterTreeLeaf
  }
  return {
    id: node.id,
    field: edit.field.id,
    op: draft.operator,
    value: resolved.kind === 'list' ? draft.members : resolved.kind === 'range' ? [draft.from, draft.to] : draft.raw,
  } as FilterTreeLeaf
}

export const FilterConditionRow = memo(function FilterConditionRow({
  node,
  role,
  fields,
  fieldsById,
  searchFilterValues,
  compact = false,
  draggable = false,
  dropPosition,
  isDragging = false,
  onChange,
  onRemove,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: FilterConditionRowProps) {
  const { t } = useTranslation()
  const field = fieldsById.get(node.field) ?? fields[0]
  const having = role === 'havingFilter'
  const edit = useMemo<FilterEdit>(() => ({ role, field, item: node as FilterNode }), [role, field, node])
  const [draft, setDraft] = useState<FilterConditionDraft>(() => initialFilterCondition(edit))
  const [allowDrag, setAllowDrag] = useState(false)
  const syncKeyRef = useRef(`${node.id}:${node.field}`)

  useEffect(() => {
    const nextKey = `${node.id}:${node.field}`
    if (syncKeyRef.current !== nextKey) {
      syncKeyRef.current = nextKey
      setDraft(initialFilterCondition(edit))
    }
  }, [edit, node.field, node.id])

  if (!field) {
    return null
  }

  const resolved = resolveFilterCondition(edit, draft)
  const { kind, inputType, optionGroups, validAggregate } = resolved
  const ctrlHeight = compact ? 'h-7' : 'h-[30px]'
  const ctrlBase = cn(
    ctrlHeight,
    'rounded-[6px] border border-input bg-background text-xs shadow-2xs transition-[color,box-shadow,border-color]',
  )

  function commitDraft(nextEdit: FilterEdit, nextDraft: FilterConditionDraft) {
    setDraft(nextDraft)
    onChange(buildConditionNode(node, nextEdit, nextDraft))
  }

  function handleFieldChange(fieldId: string) {
    const nextField = fieldsById.get(fieldId)
    if (!nextField || nextField.id === field.id) {
      return
    }
    const nextEdit: FilterEdit = { role, field: nextField }
    const nextDraft = initialFilterCondition(nextEdit)
    syncKeyRef.current = `${node.id}:${nextField.id}`
    commitDraft(nextEdit, nextDraft)
  }

  function handleOperatorChange(operator: string) {
    const nextDraft = selectFilterOperator(draft, operator)
    commitDraft(edit, nextDraft)
  }

  function patchDraft(patch: Partial<FilterConditionDraft>) {
    commitDraft(edit, { ...draft, ...patch })
  }

  const listSummary =
    draft.members.length === 0
      ? t('sql_vq_values')
      : draft.members.length <= 2
        ? draft.members.join(', ')
        : t('sql_vq_selected_count', { count: draft.members.length })

  return (
    <div
      data-slot='filter-condition-row'
      data-node-id={node.id}
      draggable={draggable && allowDrag}
      onDragStart={onDragStart ? (event) => onDragStart(event, node.id) : undefined}
      onDragOver={onDragOver ? (event) => onDragOver(event, node.id) : undefined}
      onDragLeave={onDragLeave}
      onDrop={onDrop ? (event) => onDrop(event, node.id) : undefined}
      onDragEnd={() => {
        setAllowDrag(false)
        onDragEnd?.()
      }}
      className={cn(
        'group/row relative flex min-w-0 items-center gap-1.5 rounded-md transition-opacity',
        isDragging && 'opacity-40',
        dropPosition === 'before' &&
          'before:pointer-events-none before:absolute before:-top-1 before:right-0 before:left-0 before:h-0.5 before:rounded-full before:bg-primary',
        dropPosition === 'after' &&
          'after:pointer-events-none after:absolute after:right-0 after:-bottom-1 after:left-0 after:h-0.5 after:rounded-full after:bg-primary',
      )}
    >
      {draggable && (
        <span
          data-slot='filter-drag-handle'
          role='presentation'
          title={t('sql_vq_drag_clause')}
          onPointerDown={() => setAllowDrag(true)}
          onPointerUp={() => setAllowDrag(false)}
          className='inline-flex h-6 w-4 shrink-0 cursor-grab items-center justify-center rounded-sm text-muted-foreground/45 transition-colors hover:bg-accent hover:text-accent-foreground active:cursor-grabbing group-hover/row:text-muted-foreground'
        >
          <GripVertical className='size-3.5' strokeWidth={1.75} />
        </span>
      )}

      {having && (
        <>
          <Select
            value={draft.aggregate.func}
            onValueChange={(func) =>
              patchDraft({
                aggregate:
                  func === 'quantile'
                    ? { func: 'quantile', quantile: 0.5 }
                    : { func: func as FilterConditionDraft['aggregate']['func'] },
              })
            }
          >
            <SelectTrigger
              aria-label={t('sql_vq_aggregate')}
              size='xs'
              className={cn(ctrlBase, compact ? 'w-[72px]' : 'w-[82px]', 'shrink-0 px-2 [&>svg]:size-3.5')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align='start'>
              {aggregates(field).map((func) => (
                <SelectItem key={func} value={func} className='py-1 text-xs'>
                  {t(`sql_vq_agg_${func}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {draft.aggregate.func === 'quantile' && (
            <Input
              aria-label={t('sql_vq_quantile')}
              type='number'
              min={0}
              max={1}
              step='any'
              value={Number.isFinite(draft.aggregate.quantile) ? draft.aggregate.quantile : ''}
              onChange={(event) =>
                patchDraft({
                  aggregate: { func: 'quantile', quantile: event.target.valueAsNumber },
                })
              }
              className={cn(ctrlBase, 'w-14 shrink-0 px-2 md:text-xs')}
            />
          )}
        </>
      )}

      <FieldPicker
        fields={fields}
        selectedFieldId={field.id}
        autoFocus
        onChoose={(nextField) => handleFieldChange(nextField.id)}
        trigger={
          <Button
            type='button'
            variant='outline'
            size='xs'
            aria-label={t('sql_vq_fields')}
            aria-haspopup='dialog'
            className={cn(
              ctrlBase,
              compact ? 'w-[124px] min-w-[92px] shrink' : 'w-[148px] min-w-[104px] shrink',
              'shrink-0 justify-between gap-1.5 px-2 font-medium text-foreground hover:bg-accent/70 hover:border-foreground/20',
            )}
          >
            <span className='flex min-w-0 items-center gap-1.5 truncate'>
              <FieldIcon field={field} role={having ? 'measures' : undefined} />
              <span className='truncate'>{field.name}</span>
            </span>
            <ChevronDown className='size-3.5 shrink-0 opacity-50' />
          </Button>
        }
      />

      <Select value={draft.operator} onValueChange={handleOperatorChange}>
        <SelectTrigger
          aria-label={t('sql_vq_operator')}
          size='xs'
          className={cn(
            ctrlBase,
            compact ? 'w-[100px] min-w-[80px] shrink' : 'w-[108px] min-w-[84px] shrink',
            'shrink-0 px-2 text-muted-foreground [&>svg]:size-3.5',
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align='start'>
          {optionGroups.map((group, groupIndex) => (
            <Fragment key={group.join('|') || groupIndex}>
              {groupIndex > 0 && <SelectSeparator />}
              {group.map((op) => (
                <SelectItem key={op} value={op} className='py-1 text-xs'>
                  {t(filterOperatorLabelKey(op, inputType))}
                </SelectItem>
              ))}
            </Fragment>
          ))}
        </SelectContent>
      </Select>

      {kind === 'scalar' && (
        <Input
          aria-label={t('sql_vq_value')}
          type={inputType}
          step='any'
          value={draft.raw}
          placeholder={t('sql_vq_value')}
          onChange={(event) => patchDraft({ raw: event.target.value })}
          className={cn(ctrlBase, 'min-w-[60px] flex-1 px-2.5 md:text-xs')}
        />
      )}

      {kind === 'list' && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type='button'
              variant='outline'
              size='xs'
              aria-label={t('sql_vq_values')}
              className={cn(
                ctrlBase,
                'min-w-[72px] flex-1 justify-between px-2.5 font-normal',
                draft.members.length === 0 ? 'text-muted-foreground' : 'text-foreground',
              )}
            >
              <span className='truncate'>{listSummary}</span>
              <ChevronDown className='size-3.5 shrink-0 opacity-50' />
            </Button>
          </PopoverTrigger>
          <PopoverContent align='start' collisionPadding={8} className='w-72 p-2.5'>
            <FilterMultiSelect
              fieldId={field.id}
              aggregate={having ? draft.aggregate : undefined}
              searchFilterValues={validAggregate ? searchFilterValues : undefined}
              numeric={inputType === 'number'}
              members={draft.members}
              onChange={(members) => patchDraft({ members })}
            />
          </PopoverContent>
        </Popover>
      )}

      {kind === 'range' && (
        <div className='flex min-w-[120px] flex-1 items-center gap-1'>
          <Input
            aria-label={t('sql_vq_from')}
            type={inputType}
            step='any'
            value={draft.from}
            placeholder={t('sql_vq_from')}
            onChange={(event) => patchDraft({ from: event.target.value })}
            className={cn(ctrlBase, 'min-w-0 flex-1 px-2 md:text-xs')}
          />
          <span aria-hidden='true' className='text-xs text-muted-foreground'>
            –
          </span>
          <Input
            aria-label={t('sql_vq_to')}
            type={inputType}
            step='any'
            value={draft.to}
            placeholder={t('sql_vq_to')}
            onChange={(event) => patchDraft({ to: event.target.value })}
            className={cn(ctrlBase, 'min-w-0 flex-1 px-2 md:text-xs')}
          />
        </div>
      )}

      {kind === 'relative' && (
        <div className='flex min-w-[116px] flex-1 items-center gap-1'>
          <Input
            aria-label={t(draft.operator === 'current' ? 'sql_vq_offset' : 'sql_vq_intervals')}
            type='number'
            step={1}
            min={draft.operator === 'current' ? undefined : 1}
            value={draft.amount}
            onChange={(event) => patchDraft({ amount: event.target.value })}
            className={cn(ctrlBase, 'w-16 shrink-0 px-2 md:text-xs')}
          />
          <Select
            value={draft.unit}
            onValueChange={(unit) => patchDraft({ unit: unit as FilterConditionDraft['unit'] })}
          >
            <SelectTrigger
              aria-label={t('sql_vq_unit')}
              size='xs'
              className={cn(ctrlBase, 'min-w-0 flex-1 px-2 [&>svg]:size-3.5')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align='start'>
              {timeUnits.map((unit) => (
                <SelectItem key={unit} value={unit} className='py-1 text-xs'>
                  {t(`sql_vq_unit_${unit}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {onRemove && (
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          aria-label={t('sql_vq_remove', { name: field.name })}
          onClick={() => onRemove(node.id)}
          className='size-6 shrink-0 text-muted-foreground/45 transition-colors hover:text-foreground focus-visible:text-foreground group-hover/row:text-muted-foreground'
        >
          <X className='size-3.5' strokeWidth={1.6} />
        </Button>
      )}
    </div>
  )
})
