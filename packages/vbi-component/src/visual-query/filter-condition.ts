import {
  dateOperators,
  type DateValue,
  type FilterEdit,
  isFilterNumber,
  relativeDates,
  type Unit,
} from './filter-model'
import { aggregates, type Measure } from './model'

const comparisons = ['=', '!=', '>', '>=', '<', '<='] as const
const nullChecks = ['is null', 'is not null'] as const

const textOptionGroups: readonly (readonly string[])[] = [
  ['=', '!=', 'in', 'not in'],
  ['icontains', 'not icontains'],
  nullChecks,
]
const numberOptionGroups: readonly (readonly string[])[] = [comparisons, ['between', 'not between'], nullChecks]
const dateOptionGroups: readonly (readonly string[])[] = [dateOperators, comparisons, nullChecks]

export interface FilterConditionDraft {
  aggregate: Measure['aggregate']
  operator: string
  unit: Unit
  amount: string
  inclusive: string
  from: string
  to: string
  raw: string
  members: string[]
}

function isDateFilter({ field, role }: FilterEdit) {
  return role === 'whereFilter' && (field.type === 'date' || field.type === 'datetime')
}

export function initialFilterCondition(edit: FilterEdit): FilterConditionDraft {
  const { item, field, role } = edit
  const value = item?.value
  const list = Array.isArray(value) ? value : undefined
  const date = (item?.op === 'date' ? value : {}) as DateValue
  const defaultOperator = isDateFilter(edit) ? 'range' : role === 'whereFilter' && field.type === 'string' ? 'in' : '='
  return {
    aggregate: item && 'aggregate' in item ? item.aggregate : (edit.aggregate ?? { func: aggregates(field)[0] }),
    operator: item?.op === 'date' ? (date.mode ?? date.type ?? 'range') : (item?.op ?? defaultOperator),
    unit: date.unit ?? 'month',
    amount: String(date.amount ?? date.offset ?? 1),
    inclusive: date.bounds ?? '[]',
    from: date.start ?? String(list?.[0] ?? ''),
    to: date.end ?? String(list?.[1] ?? ''),
    raw:
      date.start ??
      (list ? list.join('\n') : typeof value === 'string' || typeof value === 'number' ? String(value) : ''),
    members: [...new Set(list?.map(String).filter(Boolean))],
  }
}

export function selectFilterOperator(draft: FilterConditionDraft, operator: string) {
  const amount = operator === 'current' ? '0' : relativeDates.includes(operator) ? '1' : draft.amount
  return { ...draft, operator, amount }
}

function operandKind(operator: string) {
  if (operator.startsWith('is ')) {
    return 'none'
  }
  if (operator === 'in' || operator === 'not in') {
    return 'list'
  }
  if (operator.includes('between') || operator === 'range') {
    return 'range'
  }
  return relativeDates.includes(operator) ? 'relative' : 'scalar'
}

function readOperand(
  draft: FilterConditionDraft,
  kind: ReturnType<typeof operandKind>,
  type: 'number' | 'text' | 'date',
): { op: string; value: unknown } | undefined {
  const { operator: op, from, to, inclusive, unit, members, raw } = draft
  const isFilterDate = (value: string) => /^\d{4}-\d{2}-\d{2}/.test(value) && Number.isFinite(Date.parse(value))
  const parse = (value: string) => (type === 'number' ? Number(value) : value)
  switch (kind) {
    case 'none':
      return { op, value: undefined }
    case 'range': {
      if (!from || !to) {
        return
      }
      if (type === 'number' && (!isFilterNumber(from) || !isFilterNumber(to))) {
        return
      }
      if (type === 'date' && (!isFilterDate(from) || !isFilterDate(to))) {
        return
      }
      const start = parse(from)
      const end = parse(to)
      if (!(start <= end)) {
        return
      }
      return op === 'range'
        ? {
            op: 'date',
            value: { type: 'range', start: from, end: to, bounds: inclusive },
          }
        : { op, value: [start, end] }
    }
    case 'relative': {
      const amount = Number(draft.amount)
      if (!draft.amount.trim() || !Number.isInteger(amount) || (op !== 'current' && amount <= 0)) {
        return
      }
      return {
        op: 'date',
        value:
          op === 'current' ? { type: 'current', unit, offset: amount } : { type: 'relative', mode: op, unit, amount },
      }
    }
    case 'list':
      if (!members.length || (type === 'number' && !members.every(isFilterNumber))) {
        return
      }
      return { op, value: [...new Set(members.map(parse))] }
    case 'scalar':
      if (!raw || (type === 'number' && !isFilterNumber(raw))) {
        return
      }
      if (type === 'date' && !isFilterDate(raw)) {
        return
      }
      return { op, value: parse(raw) }
  }
}

export function resolveFilterCondition(edit: FilterEdit, draft: FilterConditionDraft) {
  const { aggregate } = draft
  const having = edit.role === 'havingFilter'
  const numeric = edit.field.type === 'number' || (having && aggregate.func !== 'min' && aggregate.func !== 'max')
  const inputType: 'number' | 'date' | 'text' = numeric ? 'number' : isDateFilter(edit) ? 'date' : 'text'
  const kind = operandKind(draft.operator)
  const baseGroups =
    inputType === 'date' ? dateOptionGroups : !having && inputType === 'text' ? textOptionGroups : numberOptionGroups
  const baseOptions = baseGroups.flat()
  const optionGroups =
    draft.operator && !baseOptions.includes(draft.operator) ? [...baseGroups, [draft.operator]] : baseGroups
  const options = optionGroups.flat()
  const validAggregate =
    aggregate.func !== 'quantile' ||
    (typeof aggregate.quantile === 'number' && aggregate.quantile >= 0 && aggregate.quantile <= 1)
  const operand = validAggregate ? readOperand(draft, kind, inputType) : undefined
  return {
    inputType,
    kind,
    options,
    optionGroups,
    validAggregate,
    condition: operand && {
      field: edit.field.id,
      ...operand,
      ...(having && { aggregate }),
    },
  }
}
