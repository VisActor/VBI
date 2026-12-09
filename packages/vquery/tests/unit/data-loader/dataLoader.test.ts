import { loadRows } from '../../../src/dataset/source/loadRows'
import type { DatasetColumn } from '../../../src/types'

describe('loadRows', () => {
  it('handles an empty CSV and fills missing trailing columns', async () => {
    await expect(loadRows({ type: 'csv', blob: new Blob([]) }, [])).resolves.toEqual([])

    await expect(loadRows({ type: 'csv', blob: new Blob(['first,second\nvalue\n']) }, [])).resolves.toEqual([
      { first: 'value', second: '' },
    ])
  })

  it('preserves empty strings for string columns while casting empty non-string values to null', async () => {
    const columns: DatasetColumn[] = [
      { name: 'text', type: 'string' },
      { name: 'amount', type: 'number' },
      { name: 'day', type: 'date' },
      { name: 'createdAt', type: 'datetime' },
      { name: 'ts', type: 'timestamp' },
    ]

    const jsonRows = [
      { text: '', amount: '', day: '', createdAt: '', ts: '' },
      { text: null, amount: null, day: null, createdAt: null, ts: null },
      { text: 'NULL', amount: 0, day: '2026-02-01', createdAt: '2026-02-01 12:00:00', ts: '2026-02-01T12:00:00Z' },
      {},
    ]

    await expect(loadRows({ type: 'json', blob: new Blob([JSON.stringify(jsonRows)]) }, columns)).resolves.toEqual([
      { text: '', amount: null, day: null, createdAt: null, ts: null },
      { text: null, amount: null, day: null, createdAt: null, ts: null },
      { text: 'NULL', amount: 0, day: '2026-02-01', createdAt: '2026-02-01 12:00:00', ts: '2026-02-01T12:00:00Z' },
      { text: null, amount: null, day: null, createdAt: null, ts: null },
    ])

    await expect(
      loadRows(
        {
          type: 'csv',
          blob: new Blob([
            'text,amount,day,createdAt,ts\n,,,,\nNULL,12,2026-02-01,2026-02-01 12:00:00,2026-02-01T12:00:00Z\n',
          ]),
        },
        columns,
      ),
    ).resolves.toEqual([
      { text: 'NULL', amount: 12, day: '2026-02-01', createdAt: '2026-02-01 12:00:00', ts: '2026-02-01T12:00:00Z' },
    ])

    await expect(
      loadRows(
        {
          type: 'csv',
          blob: new Blob(['text,amount,day,createdAt,ts\n,10,,,\n""\n']),
        },
        columns,
      ),
    ).resolves.toEqual([{ text: '', amount: 10, day: null, createdAt: null, ts: null }])
  })
})
