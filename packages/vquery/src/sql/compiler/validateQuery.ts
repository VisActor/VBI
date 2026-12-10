import { getQuerySchema } from './getQuerySchema'
import { VQueryError, type DatasetColumn, type VQueryDSL, type VQueryErrorCode } from '../../types'
import { toSqlOperator } from './utils'
import { parseNumericExpression } from '../numericExpression'

const aggregates = [
  'count',
  'count_distinct',
  'sum',
  'avg',
  'min',
  'max',
  'variance',
  'variance_pop',
  'stddev',
  'median',
  'quantile',
]
const dates = ['to_year', 'to_quarter', 'to_month', 'to_week', 'to_day', 'to_hour', 'to_minute', 'to_second']
const operators = [
  '=',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
  'like',
  'not like',
  'contains',
  'not contains',
  'ilike',
  'not ilike',
  'icontains',
  'not icontains',
  'in',
  'not in',
  'between',
  'not between',
  'is null',
  'is not null',
]

function assert(
  ok: unknown,
  message: string,
  code: VQueryErrorCode = 'INVALID_QUERY_DSL',
  column?: string,
): asserts ok {
  if (!ok) throw new VQueryError(message, { code, column })
}
const object = (value: unknown): value is Record<string, any> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const name = (value: unknown) => typeof value === 'string' && value.length > 0
const scalar = (value: unknown) =>
  (value instanceof Date && Number.isFinite(value.getTime())) ||
  value === null ||
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  (typeof value === 'number' && Number.isFinite(value))

function aggregate(value: unknown, allowDates: boolean, column?: string) {
  assert(object(value), 'Invalid aggregate', 'INVALID_AGGREGATE', column)
  assert(
    aggregates.includes(value.func) || (allowDates && dates.includes(value.func)),
    'Unsupported aggregate',
    'INVALID_AGGREGATE',
    column,
  )
  assert(
    Object.keys(value).every((key) => key === 'func' || key === 'quantile'),
    'Unsupported aggregate property',
    'INVALID_AGGREGATE',
    column,
  )
  if (value.quantile !== undefined) {
    assert(
      value.func === 'quantile' &&
        typeof value.quantile === 'number' &&
        Number.isFinite(value.quantile) &&
        value.quantile >= -1 &&
        value.quantile <= 1,
      'Invalid quantile',
      'INVALID_AGGREGATE',
      column,
    )
  }
}

export function validateQuery(dsl: unknown, columns: DatasetColumn[] = []): asserts dsl is VQueryDSL {
  const completeSchema = columns.length > 0
  assert(object(dsl), 'Expected query DSL')
  assert(
    Object.keys(dsl).every((key) => ['select', 'from', 'where', 'groupBy', 'having', 'orderBy', 'limit'].includes(key)),
    'Unsupported query property',
  )
  if (dsl.from !== undefined) {
    validateQuery(dsl.from, columns)
    columns = getQuerySchema(dsl.from, columns)
  }
  const numeric = ['sum', 'avg', 'variance', 'variance_pop', 'stddev', 'median', 'quantile']
  const columnTypes = new Map(columns.map((column) => [column.name, column.type]))
  const checkType = (field: string, func: string) => {
    if ((columnTypes.has(field) || completeSchema) && numeric.includes(func)) {
      assert(
        columnTypes.get(field) === 'number',
        `${func} requires a number column: ${field}`,
        'INVALID_COLUMN_TYPE',
        field,
      )
    }
  }
  const predicate = (node: unknown, having: boolean): void => {
    assert(object(node), 'Invalid filter', 'INVALID_FILTER')
    if ('conditions' in node) {
      assert(
        (node.op === 'and' || node.op === 'or') && Array.isArray(node.conditions),
        'Invalid filter group',
        'INVALID_FILTER',
      )
      node.conditions.forEach((child: unknown) => predicate(child, having))
      return
    }
    assert(name(node.field), 'Invalid filter field', 'INVALID_FILTER')
    if (having) {
      assert(
        object(node.aggr) && aggregates.includes(node.aggr.func),
        `Invalid having clause for field "${node.field}": aggr.func is required`,
        'INVALID_FILTER',
        node.field,
      )
      aggregate(node.aggr, false, node.field)
      checkType(node.field, node.aggr.func)
    }
    assert(typeof node.op === 'string', 'Invalid filter operator', 'INVALID_FILTER', node.field)
    const op = toSqlOperator(having ? node.op.trim().toLowerCase() : node.op)
    const isPatternOp = op.includes('like') || op.includes('contains')
    assert(
      operators.includes(op) && (!having || !isPatternOp),
      'Unsupported filter operator',
      'INVALID_FILTER',
      node.field,
    )
    if (op === 'is null' || op === 'is not null') return
    if (op === 'in' || op === 'not in') {
      assert(
        Array.isArray(node.value) ? node.value.length > 0 && node.value.every(scalar) : scalar(node.value),
        'Invalid IN values',
        'INVALID_FILTER',
        node.field,
      )
    } else if (op === 'between' || op === 'not between') {
      assert(
        Array.isArray(node.value) && node.value.length === 2 && node.value.every(scalar),
        'Invalid range',
        'INVALID_FILTER',
        node.field,
      )
    } else assert(scalar(node.value), 'Invalid filter value', 'INVALID_FILTER', node.field)
    const fieldType = columnTypes.get(node.field)
    const type = having && node.aggr.func !== 'min' && node.aggr.func !== 'max' ? 'number' : fieldType
    if (isPatternOp)
      assert(
        node.value === null || typeof node.value === 'string',
        'LIKE requires a string pattern',
        'INVALID_FILTER',
        node.field,
      )
    if (columns.length && isPatternOp)
      assert(type === 'string', `LIKE requires a string column: ${node.field}`, 'INVALID_COLUMN_TYPE', node.field)
    if (!columns.length || !type || isPatternOp) return
    const values = Array.isArray(node.value) ? node.value : [node.value]
    assert(
      values.every(
        (value: unknown) =>
          value === null ||
          (type === 'number'
            ? typeof value === 'number'
            : type === 'string'
              ? typeof value === 'string'
              : typeof value === 'string' || value instanceof Date),
      ),
      `Filter value does not match ${type} column: ${node.field}`,
      'INVALID_COLUMN_TYPE',
      node.field,
    )
  }
  assert(Array.isArray(dsl.select), 'Invalid select')
  for (const item of dsl.select) {
    if (typeof item === 'string') assert(name(item), 'Invalid select field')
    else {
      if (object(item) && item.expr !== undefined) {
        assert(
          name(item.alias) && item.field === undefined && item.aggr === undefined && item.when === undefined,
          'Invalid expression select item',
        )
        assert(
          !dsl.groupBy?.length &&
            dsl.having === undefined &&
            !dsl.select.some((other: any) => object(other) && other.aggr !== undefined),
          'Use FROM to separate expressions and aggregation',
        )
        parseNumericExpression(item.expr, item.parameters, columns, completeSchema)
        continue
      }
      assert(object(item) && name(item.field), 'Invalid select item')
      assert(item.parameters === undefined, 'Parameters require an expression', 'INVALID_QUERY_DSL', item.field)
      assert(item.alias === undefined || name(item.alias), 'Invalid select alias', 'INVALID_QUERY_DSL', item.field)
      if (item.when !== undefined) {
        assert(item.field !== '*', 'Conditional projections require a field')
        predicate(item.when, false)
      }
      assert(
        item.field !== '*' || item.aggr?.func === 'count',
        'Wildcard aggregation requires count',
        item.aggr !== undefined ? 'INVALID_AGGREGATE' : 'INVALID_QUERY_DSL',
      )
      if (item.aggr !== undefined) {
        aggregate(item.aggr, true, item.field !== '*' ? item.field : undefined)
        checkType(item.field, item.aggr.func)
      }
    }
  }
  if (dsl.where !== undefined) predicate(dsl.where, false)
  if (dsl.having !== undefined) predicate(dsl.having, true)
  if (dsl.groupBy !== undefined) assert(Array.isArray(dsl.groupBy) && dsl.groupBy.every(name), 'Invalid groupBy')
  if (dsl.orderBy !== undefined) {
    assert(Array.isArray(dsl.orderBy), 'Invalid orderBy')
    for (const item of dsl.orderBy) {
      assert(object(item) && name(item.field), 'Invalid orderBy')
      assert(
        (item.order === undefined || item.order === 'asc' || item.order === 'desc') &&
          (item.nulls === undefined || item.nulls === 'first' || item.nulls === 'last'),
        'Invalid orderBy',
        'INVALID_QUERY_DSL',
        item.field,
      )
    }
  }
  if (dsl.limit !== undefined) assert(Number.isSafeInteger(dsl.limit) && dsl.limit >= 0, 'Invalid limit')
}
