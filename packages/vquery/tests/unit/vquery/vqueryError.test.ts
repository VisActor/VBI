import { compileQuery, InMemoryQueryAdapter, VQuery, VQueryError } from '../../../src/node'
import { executeSQL } from '../../../src/adapters/query/in-memory/execute'
import { parseSQL } from '../../../src/sql/parser'
import type { DatasetColumn } from '../../../src/types'

const columns: DatasetColumn[] = [
  { name: 'c0', type: 'string' },
  { name: 'c1', type: 'number' },
]

describe('VQueryError structured errors', () => {
  it('attaches structured code and column on column type validation errors', () => {
    try {
      compileQuery({ select: [{ field: 'c0', aggr: { func: 'sum' } }] }, { table: 't', dialect: 'duckdb', columns })
      throw new Error('expected throw')
    } catch (error) {
      expect(error).toBeInstanceOf(VQueryError)
      expect(error).toBeInstanceOf(Error)
      const err = error as VQueryError
      expect(err.name).toBe('VQueryError')
      expect(err.code).toBe('INVALID_COLUMN_TYPE')
      expect(err.column).toBe('c0')
      expect(err.message).toBe('sum requires a number column: c0')
    }

    try {
      compileQuery(
        { select: ['c1'], where: { field: 'c1', op: 'like', value: 'a%' } },
        { table: 't', dialect: 'duckdb', columns },
      )
      throw new Error('expected throw')
    } catch (error) {
      expect(error).toBeInstanceOf(VQueryError)
      expect((error as VQueryError).code).toBe('INVALID_COLUMN_TYPE')
      expect((error as VQueryError).column).toBe('c1')
    }

    try {
      compileQuery(
        { select: ['c1'], where: { field: 'c1', op: '=', value: 'not-a-number' } },
        { table: 't', dialect: 'duckdb', columns },
      )
      throw new Error('expected throw')
    } catch (error) {
      expect(error).toBeInstanceOf(VQueryError)
      expect((error as VQueryError).code).toBe('INVALID_COLUMN_TYPE')
      expect((error as VQueryError).column).toBe('c1')
    }

    try {
      VQuery.validateExpression('c0 + 1', { columns })
      throw new Error('expected throw')
    } catch (error) {
      expect(error).toBeInstanceOf(VQueryError)
      expect((error as VQueryError).code).toBe('INVALID_COLUMN_TYPE')
      expect((error as VQueryError).column).toBe('c0')
    }
  })

  it('wraps expression parser syntax, SQL parser, aggregate, filter, and runtime execution errors as VQueryError', async () => {
    // Expression parser syntax & parameter errors -> INVALID_EXPRESSION with cause
    for (const [expr, opts] of [
      ['1 +', undefined],
      ['?', undefined],
      ['1', { parameters: [2] }],
      ['t.c1 + 1', { columns }],
    ] as const) {
      try {
        VQuery.validateExpression(expr, opts as any)
        throw new Error('expected throw')
      } catch (error) {
        expect(error).toBeInstanceOf(VQueryError)
        expect((error as VQueryError).code).toBe('INVALID_EXPRESSION')
        expect((error as VQueryError).cause).toBeInstanceOf(Error)
      }
    }

    // INVALID_AGGREGATE with column metadata
    expect(() =>
      compileQuery({ select: [{ field: 'c1', aggr: { func: 'bogus' as any } }] }, { table: 't', dialect: 'duckdb' }),
    ).toThrow(expect.objectContaining({ name: 'VQueryError', code: 'INVALID_AGGREGATE', column: 'c1' }))
    expect(() =>
      compileQuery(
        { select: ['c0'], having: { field: 'c1', aggr: { func: 'quantile', quantile: 5 }, op: '>', value: 1 } },
        { table: 't', dialect: 'duckdb' },
      ),
    ).toThrow(expect.objectContaining({ name: 'VQueryError', code: 'INVALID_AGGREGATE', column: 'c1' }))
    expect(() =>
      compileQuery({ select: [{ field: '*', aggr: { func: 'sum' } }] }, { table: 't', dialect: 'duckdb' }),
    ).toThrow(expect.objectContaining({ name: 'VQueryError', code: 'INVALID_AGGREGATE' }))
    expect(() => compileQuery({ select: [{ field: '*' }] }, { table: 't', dialect: 'duckdb' })).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_QUERY_DSL' }),
    )

    // INVALID_FILTER and INVALID_QUERY_DSL with column metadata
    expect(() =>
      compileQuery(
        { select: ['c0'], where: { field: 'c0', op: 'bad_op' as any, value: 'x' } },
        { table: 't', dialect: 'duckdb' },
      ),
    ).toThrow(expect.objectContaining({ name: 'VQueryError', code: 'INVALID_FILTER', column: 'c0' }))
    expect(() =>
      compileQuery(
        { select: ['c0'], orderBy: [{ field: 'c0', order: 'sideways' as any }] },
        { table: 't', dialect: 'duckdb' },
      ),
    ).toThrow(expect.objectContaining({ name: 'VQueryError', code: 'INVALID_QUERY_DSL', column: 'c0' }))

    // INVALID_SQL from adapter.query(sql) and executeSQL
    const adapter = new InMemoryQueryAdapter()
    await adapter.open()
    await expect(adapter.query('select @')).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'INVALID_SQL',
    })
    await adapter.close()

    expect(() => executeSQL(parseSQL('select quantile(c1) as q from t'), [{ c1: 1 }])).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_AGGREGATE' }),
    )
    expect(() => executeSQL(parseSQL('select quantile(c1, 2) as q from t'), [{ c1: 1 }])).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_AGGREGATE' }),
    )
    expect(() => executeSQL(parseSQL('select c1 * c1 as big from t'), [{ c1: 1e308 }])).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_EXPRESSION' }),
    )
    expect(() => executeSQL(parseSQL('select unknown_fn(c1) as x from t'), [{ c1: 1 }])).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_SQL' }),
    )
    expect(() => executeSQL(parseSQL('select c1 + 1 from t'), [{ c1: 1 }])).toThrow(
      expect.objectContaining({ name: 'VQueryError', code: 'INVALID_SQL' }),
    )
  })

  it('attaches structured codes on dataset, adapter, data source, and cause options', async () => {
    const rootCause = new Error('root')
    const wrapped = new VQueryError('wrapped', { code: 'INVALID_QUERY_DSL', cause: rootCause })
    expect(wrapped.cause).toBe(rootCause)
    expect(wrapped.column).toBeUndefined()

    const adapter = new InMemoryQueryAdapter()
    await expect(adapter.query('select 1')).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'ADAPTER_NOT_OPEN',
    })
    await adapter.open()
    await expect(adapter.query('select * from missing')).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'DATASET_NOT_LOADED',
    })
    await expect(adapter.loadDataset('bad', columns, { type: 'json', blob: new Blob(['42']) })).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'UNSUPPORTED_DATA_SOURCE',
    })
    await adapter.close()

    const vquery = new VQuery()
    await expect(vquery.connectDataset('missing')).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'DATASET_NOT_FOUND',
    })
    await vquery.createDataset('dup', columns, { type: 'json', rawDataset: [] })
    await expect(vquery.createDataset('dup', columns, { type: 'json', rawDataset: [] })).rejects.toMatchObject({
      name: 'VQueryError',
      code: 'DATASET_ALREADY_EXISTS',
    })
    await vquery.close()
  })
})
