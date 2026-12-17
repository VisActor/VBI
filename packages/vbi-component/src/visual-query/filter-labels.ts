import type { Translate } from '../i18n'
import type { SourceField } from '../query/model'
import { dateOperators, type DateValue, type FilterNode } from './filter-model'

const operatorKeys: Record<string, string> = {
  '=': 'eq',
  '!=': 'ne',
  '>': 'gt',
  '>=': 'gte',
  '<': 'lt',
  '<=': 'lte',
}
const operatorKey = (op: string) => operatorKeys[op] ?? op.replaceAll(' ', '_')

const dateComparisonKeys: Record<string, string> = {
  '>': 'date_after',
  '>=': 'date_on_or_after',
  '<': 'date_before',
  '<=': 'date_on_or_before',
}

export function filterOperatorLabelKey(operator: string, inputType?: 'number' | 'text' | 'date') {
  if (inputType === 'date' && operator in dateComparisonKeys) {
    return `sql_vq_${dateComparisonKeys[operator]}`
  }
  return `sql_vq_${dateOperators.includes(operator) ? 'date' : 'op'}_${operatorKey(operator)}`
}

export function filterLabel(item: FilterNode, field: SourceField, t: Translate, options?: { expandValues?: boolean }) {
  const value = item.value
  const aggregation = 'aggregate' in item ? t(`sql_vq_agg_${item.aggregate.func}`) : ''
  const name = aggregation ? `${aggregation}(${field.name})` : field.name
  if (item.op === 'date') {
    const date = value as DateValue
    const summary =
      date.type === 'range'
        ? `${date.start} – ${date.end}`
        : [t(`sql_vq_date_${date.mode ?? date.type}`), date.amount ?? date.offset, t(`sql_vq_unit_${date.unit}`)]
            .filter((x) => x !== undefined)
            .join(' ')
    return `${name} · ${summary}`
  }
  const isListOp = item.op === 'in' || item.op === 'not in'
  if (!options?.expandValues && isListOp && Array.isArray(value) && value.length > 1) {
    return [name, t(`sql_vq_op_${operatorKey(item.op)}`), t('sql_vq_value_count', { count: value.length })].join(' ')
  }
  const formatScalar = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : String(v))
  const printable = Array.isArray(value)
    ? value.length === 0
      ? ''
      : options?.expandValues && isListOp
        ? `(${value.map(formatScalar).join(', ')})`
        : value.map(formatScalar).join(', ')
    : value == null
      ? ''
      : String(value)
  const isDate = !('aggregate' in item) && (field.type === 'date' || field.type === 'datetime')
  const opLabel = t(filterOperatorLabelKey(item.op, isDate ? 'date' : undefined))
  return [name, opLabel, printable].filter(Boolean).join(' ')
}
