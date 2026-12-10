import { compileQuery, InMemoryQueryAdapter, VQuery, VQueryError } from '../../../src/node'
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

  it('attaches structured codes on dataset, adapter, and cause options', async () => {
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
