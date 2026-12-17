import type {
  VBIHavingClause,
  VBIHavingFilter,
  VBIHavingGroup,
  VBIWhereClause,
  VBIWhereFilter,
  VBIWhereGroup,
} from '@visactor/vbi'

import { initialFilterCondition, resolveFilterCondition } from '../visual-query/filter-condition'
import { filterLabel } from '../visual-query/filter-labels'
import type { FilterNode } from '../visual-query/filter-model'
import { aggregates, bindingId, type FilterRole } from '../visual-query/model'
import type { Translate } from '../i18n'
import type { SourceField } from '../query/model'

export type FilterLogicOp = 'and' | 'or'
export type FilterTreeGroup = VBIWhereGroup | VBIHavingGroup
export type FilterTreeClause = VBIWhereClause | VBIHavingClause
export type FilterTreeLeaf = VBIWhereFilter | VBIHavingFilter

export type FilterTreeDropTarget = { kind: 'before' | 'after'; targetId: string } | { kind: 'into'; groupId: string }

export function isFilterTreeGroup(clause: FilterTreeClause | undefined): clause is FilterTreeGroup {
  return Boolean(clause && 'conditions' in clause && Array.isArray(clause.conditions))
}

export function findGroupById<TGroup extends FilterTreeGroup>(root: TGroup, groupId: string): TGroup | undefined {
  if (root.id === groupId) {
    return root
  }
  for (const child of root.conditions) {
    if (isFilterTreeGroup(child)) {
      const found = findGroupById(child as TGroup, groupId)
      if (found) {
        return found
      }
    }
  }
  return undefined
}

export function containsClauseId(root: FilterTreeClause, id: string): boolean {
  if (root.id === id) {
    return true
  }
  if (!isFilterTreeGroup(root)) {
    return false
  }
  return root.conditions.some((child) => containsClauseId(child, id))
}

export function countLeafConditions(node: FilterTreeClause): number {
  if (!isFilterTreeGroup(node)) {
    return 1
  }
  return node.conditions.reduce((total, child) => total + countLeafConditions(child), 0)
}

export function hasNestedGroup(group: FilterTreeGroup): boolean {
  return group.conditions.some((child) => isFilterTreeGroup(child))
}

export function createEmptyGroup<TGroup extends FilterTreeGroup>(
  op: FilterLogicOp,
  conditions: TGroup['conditions'] = [] as unknown as TGroup['conditions'],
  idFactory: (prefix: string) => string = bindingId,
): TGroup {
  return {
    id: idFactory('fg'),
    op,
    conditions: [...conditions],
  } as TGroup
}

export function createConditionForField(
  role: FilterRole,
  field: SourceField,
  idFactory: (prefix: string) => string = bindingId,
): FilterTreeLeaf {
  if (role === 'havingFilter') {
    return {
      id: idFactory('hf'),
      field: field.id,
      aggregate: { func: aggregates(field)[0] },
      op: '>',
      value: '',
    } as VBIHavingFilter
  }
  return {
    id: idFactory('wf'),
    field: field.id,
    op: '=',
    value: '',
  } as VBIWhereFilter
}

export function createDefaultCondition(
  role: FilterRole,
  fields: SourceField[],
  idFactory: (prefix: string) => string = bindingId,
): FilterTreeLeaf | undefined {
  const field = role === 'havingFilter' ? (fields.find((item) => item.type === 'number') ?? fields[0]) : fields[0]
  if (!field) {
    return undefined
  }
  return createConditionForField(role, field, idFactory)
}

export function toggleGroupOp<TGroup extends FilterTreeGroup>(
  root: TGroup,
  groupId: string,
  nextOp?: FilterLogicOp,
): TGroup {
  if (root.id === groupId) {
    const op = nextOp ?? (root.op === 'and' ? 'or' : 'and')
    return op === root.op ? root : ({ ...root, op } as TGroup)
  }
  let changed = false
  const conditions = root.conditions.map((child) => {
    if (!isFilterTreeGroup(child)) {
      return child
    }
    const updated = toggleGroupOp(child as TGroup, groupId, nextOp)
    if (updated !== child) {
      changed = true
    }
    return updated
  })
  return changed ? ({ ...root, conditions } as TGroup) : root
}

export function appendClauseToGroup<TGroup extends FilterTreeGroup>(
  root: TGroup,
  groupId: string,
  clause: TGroup['conditions'][number],
): TGroup {
  if (root.id === groupId) {
    return {
      ...root,
      conditions: [...root.conditions, clause],
    } as TGroup
  }
  let changed = false
  const conditions = root.conditions.map((child) => {
    if (!isFilterTreeGroup(child)) {
      return child
    }
    const updated = appendClauseToGroup(child as TGroup, groupId, clause)
    if (updated !== child) {
      changed = true
    }
    return updated
  })
  return changed ? ({ ...root, conditions } as TGroup) : root
}

export function updateConditionInTree<TGroup extends FilterTreeGroup>(
  root: TGroup,
  nodeId: string,
  nextNode: FilterTreeLeaf,
): TGroup {
  let changed = false
  const conditions = root.conditions.map((child) => {
    if (isFilterTreeGroup(child)) {
      const updated = updateConditionInTree(child as TGroup, nodeId, nextNode)
      if (updated !== child) {
        changed = true
      }
      return updated
    }
    if (child.id === nodeId) {
      changed = true
      return nextNode
    }
    return child
  })
  return changed ? ({ ...root, conditions } as TGroup) : root
}

export function replaceGroupInTree<TGroup extends FilterTreeGroup>(
  root: TGroup,
  groupId: string,
  nextGroup: TGroup,
): TGroup {
  if (root.id === groupId) {
    return nextGroup
  }
  let changed = false
  const conditions = root.conditions.map((child) => {
    if (!isFilterTreeGroup(child)) {
      return child
    }
    const updated = replaceGroupInTree(child as TGroup, groupId, nextGroup)
    if (updated !== child) {
      changed = true
    }
    return updated
  })
  return changed ? ({ ...root, conditions } as TGroup) : root
}

export function removeClauseFromTree<TGroup extends FilterTreeGroup>(root: TGroup, id: string): TGroup {
  let changed = false
  const conditions: FilterTreeClause[] = []
  for (const child of root.conditions) {
    if (child.id === id) {
      changed = true
      continue
    }
    if (isFilterTreeGroup(child)) {
      const updated = removeClauseFromTree(child as TGroup, id)
      if (updated !== child) {
        changed = true
      }
      conditions.push(updated)
    } else {
      conditions.push(child)
    }
  }
  return changed ? ({ ...root, conditions } as TGroup) : root
}

export function unwrapGroupInTree<TGroup extends FilterTreeGroup>(root: TGroup, groupId: string): TGroup {
  if (root.id === groupId) {
    return root
  }
  let changed = false
  const conditions: FilterTreeClause[] = []
  for (const child of root.conditions) {
    if (isFilterTreeGroup(child)) {
      if (child.id === groupId) {
        changed = true
        conditions.push(...child.conditions)
      } else {
        const updated = unwrapGroupInTree(child as TGroup, groupId)
        if (updated !== child) {
          changed = true
        }
        conditions.push(updated)
      }
    } else {
      conditions.push(child)
    }
  }
  return changed ? ({ ...root, conditions } as TGroup) : root
}

function extractClause<TGroup extends FilterTreeGroup>(
  root: TGroup,
  id: string,
): { tree: TGroup; extracted?: FilterTreeClause } {
  let extracted: FilterTreeClause | undefined
  const conditions: FilterTreeClause[] = []
  for (const child of root.conditions) {
    if (child.id === id) {
      extracted = child
      continue
    }
    if (isFilterTreeGroup(child) && !extracted) {
      const nested = extractClause(child as TGroup, id)
      if (nested.extracted) {
        extracted = nested.extracted
      }
      conditions.push(nested.tree)
    } else {
      conditions.push(child)
    }
  }
  return extracted ? { tree: { ...root, conditions } as TGroup, extracted } : { tree: root }
}

function insertRelative<TGroup extends FilterTreeGroup>(
  root: TGroup,
  targetId: string,
  clause: FilterTreeClause,
  position: 'before' | 'after',
): { tree: TGroup; inserted: boolean } {
  let inserted = false
  const conditions: FilterTreeClause[] = []
  for (const child of root.conditions) {
    if (child.id === targetId) {
      inserted = true
      if (position === 'before') {
        conditions.push(clause, child)
      } else {
        conditions.push(child, clause)
      }
      continue
    }
    if (isFilterTreeGroup(child) && !inserted) {
      const nested = insertRelative(child as TGroup, targetId, clause, position)
      if (nested.inserted) {
        inserted = true
      }
      conditions.push(nested.tree)
    } else {
      conditions.push(child)
    }
  }
  return inserted ? { tree: { ...root, conditions } as TGroup, inserted: true } : { tree: root, inserted: false }
}

export function moveClauseInTree<TGroup extends FilterTreeGroup>(
  root: TGroup,
  draggedId: string,
  target: FilterTreeDropTarget,
): TGroup {
  if (root.id === draggedId) {
    return root
  }
  if (target.kind === 'into' && target.groupId === draggedId) {
    return root
  }
  if (target.kind !== 'into' && target.targetId === draggedId) {
    return root
  }
  const { tree: withoutDragged, extracted } = extractClause(root, draggedId)
  if (!extracted) {
    return root
  }
  // Prevent dropping a group into itself or one of its descendants
  const targetAnchorId = target.kind === 'into' ? target.groupId : target.targetId
  if (containsClauseId(extracted, targetAnchorId)) {
    return root
  }
  if (target.kind === 'into') {
    return appendClauseToGroup(withoutDragged, target.groupId, extracted as TGroup['conditions'][number])
  }
  const inserted = insertRelative(withoutDragged, target.targetId, extracted, target.kind)
  return inserted.inserted ? inserted.tree : root
}

export function isCompleteFilterCondition(
  clause: FilterTreeLeaf,
  role: FilterRole,
  fieldsById: Map<string, SourceField>,
): boolean {
  const field = fieldsById.get(clause.field)
  if (!field) {
    return false
  }
  const edit = { role, field, item: clause as FilterNode }
  const draft = initialFilterCondition(edit)
  return Boolean(resolveFilterCondition(edit, draft).condition)
}

export function hasIncompleteFilterCondition(
  root: FilterTreeGroup,
  role: FilterRole,
  fieldsById: Map<string, SourceField>,
): boolean {
  return root.conditions.some((child) =>
    isFilterTreeGroup(child)
      ? hasIncompleteFilterCondition(child, role, fieldsById)
      : !isCompleteFilterCondition(child, role, fieldsById),
  )
}

export function pruneFilterTree<TGroup extends FilterTreeGroup>(
  root: TGroup,
  role: FilterRole,
  fieldsById: Map<string, SourceField>,
): TGroup {
  const conditions: FilterTreeClause[] = []
  for (const child of root.conditions) {
    if (isFilterTreeGroup(child)) {
      const pruned = pruneFilterTree(child as TGroup, role, fieldsById)
      if (pruned.conditions.length > 0) {
        conditions.push(pruned)
      }
    } else if (isCompleteFilterCondition(child, role, fieldsById)) {
      conditions.push(child)
    }
  }
  return { ...root, conditions } as TGroup
}

export function formatFilterTreeExpression(
  node: FilterTreeClause,
  fieldsById: Map<string, SourceField>,
  t: Translate,
  depth = 0,
): string {
  if (!isFilterTreeGroup(node)) {
    const field = fieldsById.get(node.field)
    if (!field) {
      return node.field
    }
    return filterLabel(node as FilterNode, field, t, { expandValues: true })
  }
  if (node.conditions.length === 0) {
    return t('sql_vq_empty_group')
  }
  const sep = ` ${node.op.toUpperCase()} `
  const parts = node.conditions
    .map((child) => formatFilterTreeExpression(child, fieldsById, t, depth + 1))
    .filter(Boolean)
  const joined = parts.join(sep)
  return depth === 0 ? joined : `(${joined})`
}

export function formatFilterGroupSummary(
  group: FilterTreeGroup,
  fieldsById: Map<string, SourceField>,
  t: Translate,
): string {
  if (group.conditions.length === 0) {
    return t('sql_vq_empty_group')
  }
  const leaves = countLeafConditions(group)
  const nested = hasNestedGroup(group)
  if (!nested && group.conditions.length <= 2) {
    return group.conditions
      .map((child) => {
        if (isFilterTreeGroup(child)) {
          return ''
        }
        const field = fieldsById.get(child.field)
        return field ? filterLabel(child as FilterNode, field, t) : child.field
      })
      .filter(Boolean)
      .join(' · ')
  }
  if (nested) {
    return t('sql_vq_group_nested_summary', { count: leaves })
  }
  return t('sql_vq_condition_count', { count: leaves })
}
