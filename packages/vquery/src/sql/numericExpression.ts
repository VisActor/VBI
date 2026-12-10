import { parseSQLExpression } from './parser'
import type { Expression } from './ast'
import { VQueryError, type DatasetColumn } from '../types'

/** Parse a portable numeric expression; identifiers and constants remain separate SQL nodes. */
export const parseNumericExpression = (
  expression: string,
  parameters: (number | null)[] = [],
  columns: DatasetColumn[] = [],
  completeSchema: boolean = columns.length > 0,
): Expression => {
  if (typeof expression !== 'string' || !expression.trim())
    throw new VQueryError('Expected numeric expression', { code: 'INVALID_EXPRESSION' })
  if (
    !Array.isArray(parameters) ||
    parameters.some((value) => value !== null && (typeof value !== 'number' || !Number.isFinite(value)))
  )
    throw new VQueryError('Expression parameters must be finite numbers or null', { code: 'INVALID_EXPRESSION' })
  const types = new Map(columns.map((column) => [column.name, column.type]))
  const validate = (node: Expression): void => {
    switch (node.type) {
      case 'field':
        if (!node.name) throw new VQueryError('Expected expression field', { code: 'INVALID_EXPRESSION' })
        if ((types.has(node.name) || completeSchema) && types.get(node.name) !== 'number')
          throw new VQueryError(`Expression requires a number column: ${node.name}`, {
            code: 'INVALID_COLUMN_TYPE',
            column: node.name,
          })
        return
      case 'literal':
        if (node.value !== null && (typeof node.value !== 'number' || !Number.isFinite(node.value)))
          throw new VQueryError('Expression constants must be finite numbers or null', { code: 'INVALID_EXPRESSION' })
        return
      case 'unary':
        return validate(node.value)
      case 'binary':
        validate(node.left)
        return validate(node.right)
      case 'call':
        if (
          node.distinct ||
          !['abs', 'coalesce', 'nullif'].includes(node.name) ||
          node.arguments.length !== (node.name === 'abs' ? 1 : 2)
        )
          throw new VQueryError(`Unsupported numeric function: ${node.name}`, { code: 'INVALID_EXPRESSION' })
        node.arguments.forEach(validate)
        return
      default:
        throw new VQueryError('Unsupported numeric expression', { code: 'INVALID_EXPRESSION' })
    }
  }
  let ast: Expression
  try {
    ast = parseSQLExpression(expression, parameters)
  } catch (error) {
    throw new VQueryError((error as Error).message, { code: 'INVALID_EXPRESSION', cause: error })
  }
  validate(ast)
  return ast
}
