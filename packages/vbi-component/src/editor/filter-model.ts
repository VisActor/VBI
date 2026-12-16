import type { QueryConfig, SourceField } from '../query/model'
import { type FilterRole, type Measure, placeBefore, type SourceDrag, withoutBinding } from './model'

type WhereClause = QueryConfig['whereFilter']['conditions'][number]
type HavingClause = QueryConfig['havingFilter']['conditions'][number]
export type FilterNode = Exclude<WhereClause | HavingClause, { conditions: unknown[] }>
export type FilterEdit = {
  role: FilterRole
  field: SourceField
  before?: string
  source?: SourceDrag
  item?: FilterNode
  aggregate?: Measure['aggregate']
}

export function filterEditForDrop(
  config: QueryConfig,
  role: FilterRole,
  field: SourceField,
  source: SourceDrag,
  before?: string,
): FilterEdit {
  const measure =
    role === 'havingFilter' && source.from === 'measures'
      ? config.measures.find((node) => node.id === source.bindingId)
      : undefined
  return { role, field, source, before, aggregate: measure?.aggregate }
}

export function saveCondition<T extends { id: string }>(conditions: T[], edit: FilterEdit, condition: T): T[] {
  return edit.item
    ? conditions.map((entry) => (entry.id === condition.id ? condition : entry))
    : placeBefore(conditions, condition, edit.before)
}

export function filterValueScope(config: QueryConfig, { role, source }: FilterEdit) {
  if (
    role !== 'havingFilter' ||
    !source?.bindingId ||
    (source.from !== 'dimensions' && source.from !== 'whereFilter')
  ) {
    return undefined
  }
  const { dimensions, whereFilter } = withoutBinding(config, source.from, source.bindingId)
  return { dimensions, whereFilter }
}

export function saveFilter(config: QueryConfig, edit: FilterEdit, node: FilterNode): QueryConfig {
  const { role, source } = edit
  const base = source?.from && source.bindingId ? withoutBinding(config, source.from, source.bindingId) : config
  const group = base[role]
  return {
    ...base,
    [role]: {
      ...group,
      conditions: saveCondition(group.conditions, edit, node),
    },
  }
}

export function moveFilter(config: QueryConfig, role: FilterRole, id: string, before?: string): QueryConfig {
  const group = config[role]
  const moved = group.conditions.find((node) => node.id === id)
  if (!moved) {
    return config
  }
  const conditions = placeBefore(group.conditions, moved, before)
  return conditions === group.conditions ? config : { ...config, [role]: { ...group, conditions } }
}

export function setFilterLogic(config: QueryConfig, role: FilterRole, op: QueryConfig[FilterRole]['op']): QueryConfig {
  const group = config[role]
  return group.op === op ? config : { ...config, [role]: { ...group, op } }
}

export const relativeDates = ['last', 'next', 'current']
export const dateOperators = ['range', ...relativeDates]
export const timeUnits = ['year', 'quarter', 'month', 'week', 'day'] as const
export type Unit = (typeof timeUnits)[number]
export type DateValue = {
  type?: string
  mode?: string
  unit?: Unit
  amount?: number
  offset?: number
  start?: string
  end?: string
  bounds?: string
}

export function isFilterNumber(text: string) {
  return text.trim() !== '' && Number.isFinite(Number(text))
}
