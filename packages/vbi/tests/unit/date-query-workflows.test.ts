import { rs } from '@rstest/core'
import { createVBI } from '@visactor/vbi'
import type { VBIWhereDatePredicate } from '@visactor/vbi'
import { resolveDatePredicate } from 'src/query-builder/pipeline/resolveDatePredicate'
import { zVBIMeasureFormat } from 'src/types/chartDSL/measures/measures'

const now = new Date('2026-10-28T12:00:00Z')
const cases: Array<[VBIWhereDatePredicate, string, string]> = [
  [{ type: 'range', start: '2026-01-01', end: '2026-02-01' }, '2026-01-01', '2026-02-01'],
  [{ type: 'period', unit: 'year', year: 2026 }, '2026-01-01', '2027-01-01'],
  [{ type: 'period', unit: 'quarter', year: 2026, quarter: 4 }, '2026-10-01', '2027-01-01'],
  [{ type: 'period', unit: 'month', year: 2024, month: 2 }, '2024-02-01', '2024-03-01'],
  [{ type: 'period', unit: 'week', year: 2026, week: 1 }, '2025-12-29', '2026-01-05'],
  [{ type: 'period', unit: 'day', date: '2024-02-29' }, '2024-02-29', '2024-03-01'],
  [{ type: 'current', unit: 'year' }, '2026-01-01', '2027-01-01'],
  [{ type: 'current', unit: 'quarter' }, '2026-10-01', '2027-01-01'],
  [{ type: 'current', unit: 'month', offset: -1 }, '2026-09-01', '2026-10-01'],
  [{ type: 'current', unit: 'week' }, '2026-10-26', '2026-11-02'],
  [{ type: 'current', unit: 'day', offset: 1 }, '2026-10-29', '2026-10-30'],
  [{ type: 'relative', unit: 'year', amount: 1, mode: 'last' }, '2025-10-28', '2026-10-28'],
  [{ type: 'relative', unit: 'quarter', amount: 1, mode: 'last' }, '2026-07-28', '2026-10-28'],
  [{ type: 'relative', unit: 'month', amount: 1, mode: 'last' }, '2026-09-28', '2026-10-28'],
  [{ type: 'relative', unit: 'week', amount: 1, mode: 'next' }, '2026-10-28', '2026-11-04'],
  [{ type: 'relative', unit: 'day', amount: 2, mode: 'last' }, '2026-10-26', '2026-10-28'],
]

describe('date query boundaries', () => {
  for (const [predicate, start, end] of cases) {
    it(`resolves ${JSON.stringify(predicate)} as a half-open UTC interval`, () => {
      expect(resolveDatePredicate(predicate, now)).toEqual({ start, end, bounds: '[)' })
    })
  }

  it('uses the current clock only when no explicit clock is supplied', () => {
    rs.useFakeTimers({ toFake: ['Date'] })
    rs.setSystemTime(now)
    try {
      expect(resolveDatePredicate({ type: 'current', unit: 'day' })).toEqual({
        start: '2026-10-28',
        end: '2026-10-29',
        bounds: '[)',
      })
      expect(resolveDatePredicate({ type: 'relative', unit: 'day', amount: 1, mode: 'last' })).toEqual({
        start: '2026-10-27',
        end: '2026-10-28',
        bounds: '[)',
      })
    } finally {
      rs.useRealTimers()
    }
  })

  it('resolves relative complete periods for last and next modes across units', () => {
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'last', amount: 1, unit: 'month', complete: true }, now),
    ).toEqual({
      start: '2026-09-01',
      end: '2026-10-01',
      bounds: '[)',
    })
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'next', amount: 2, unit: 'month', complete: true }, now),
    ).toEqual({
      start: '2026-11-01',
      end: '2027-01-01',
      bounds: '[)',
    })
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'last', amount: 1, unit: 'year', complete: true }, now),
    ).toEqual({
      start: '2025-01-01',
      end: '2026-01-01',
      bounds: '[)',
    })
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'last', amount: 1, unit: 'quarter', complete: true }, now),
    ).toEqual({
      start: '2026-07-01',
      end: '2026-10-01',
      bounds: '[)',
    })
    const sunday = new Date('2026-11-01T12:00:00Z')
    const monday = new Date('2026-10-26T12:00:00Z')
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'last', amount: 1, unit: 'week', complete: true }, sunday),
    ).toEqual({
      start: '2026-10-19',
      end: '2026-10-26',
      bounds: '[)',
    })
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'next', amount: 1, unit: 'week', complete: true }, monday),
    ).toEqual({
      start: '2026-11-02',
      end: '2026-11-09',
      bounds: '[)',
    })
    expect(
      resolveDatePredicate({ type: 'relative', mode: 'next', amount: 1, unit: 'day', complete: true }, now),
    ).toEqual({
      start: '2026-10-29',
      end: '2026-10-30',
      bounds: '[)',
    })
  })

  it('expands closed date-only ranges to next-day half-open, handles 00-99 years and invalid dates safely, and keeps explicit timestamps inclusive', () => {
    expect(resolveDatePredicate({ type: 'range', start: '2026-01-01', end: '2026-01-05', bounds: '[]' })).toEqual({
      start: '2026-01-01',
      end: '2026-01-06',
      bounds: '[)',
    })
    expect(resolveDatePredicate({ type: 'range', start: '0099-01-01', end: '0099-12-31', bounds: '[]' })).toEqual({
      start: '0099-01-01',
      end: '0100-01-01',
      bounds: '[)',
    })
    expect(resolveDatePredicate({ type: 'range', start: '2026-02-01', end: '2026-02-30', bounds: '[]' })).toEqual({
      start: '2026-02-01',
      end: '2026-02-30',
      bounds: '[]',
    })
    expect(resolveDatePredicate({ type: 'range', start: '2026-01-01', end: '2026-13-45', bounds: '[]' })).toEqual({
      start: '2026-01-01',
      end: '2026-13-45',
      bounds: '[]',
    })
    expect(
      resolveDatePredicate({ type: 'range', start: '2026-01-01 08:00:00', end: '2026-01-05 12:00:00', bounds: '[]' }),
    ).toEqual({
      start: '2026-01-01 08:00:00',
      end: '2026-01-05 12:00:00',
      bounds: '[]',
    })
  })

  it('wraps range predicates in AND groups inside an OR group without flattening', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('dates'))
    chart.whereFilter.setOperator('or').add('date', (n) =>
      n.setDate({
        type: 'range',
        start: new Date('2026-01-01Z'),
        end: new Date('2026-01-31Z'),
        bounds: '[]',
      }),
    )
    chart.whereFilter.add('date', (n) => n.setDate({ type: 'period', unit: 'day', date: new Date('2026-02-01Z') }))
    chart.whereFilter.add('score', (n) => n.setOperator('between').setValue([12, 15]))
    chart.whereFilter.add('score', (n) => n.setOperator('between').setValue({ min: 20 }))
    chart.whereFilter.add('score', (n) => n.setOperator('not between').setValue([1, 5]))
    expect(chart.buildVQuery()).toMatchObject({
      where: {
        op: 'or',
        conditions: [
          {
            op: 'and',
            conditions: [
              { field: 'date', op: '>=', value: '2026-01-01' },
              { field: 'date', op: '<', value: '2026-02-01' },
            ],
          },
          {
            op: 'and',
            conditions: [
              { field: 'date', op: '>=', value: '2026-02-01' },
              { field: 'date', op: '<', value: '2026-02-02' },
            ],
          },
          {
            op: 'and',
            conditions: [
              { field: 'score', op: '>=', value: 12 },
              { field: 'score', op: '<=', value: 15 },
            ],
          },
          { field: 'score', op: '>=', value: 20 },
          {
            op: 'or',
            conditions: [
              { field: 'score', op: '<', value: 1 },
              { field: 'score', op: '>', value: 5 },
            ],
          },
        ],
      },
    })
    chart.doc.destroy()
  })

  it('keeps <= when closed date range end includes explicit time', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('dates'))
    chart.whereFilter.add('ts', (n) =>
      n.setDate({
        type: 'range',
        start: '2026-01-01 00:00:00',
        end: '2026-01-05 12:30:00',
        bounds: '[]',
      }),
    )
    expect(chart.buildVQuery()).toMatchObject({
      where: {
        op: 'and',
        conditions: [
          { field: 'ts', op: '>=', value: '2026-01-01 00:00:00' },
          { field: 'ts', op: '<=', value: '2026-01-05 12:30:00' },
        ],
      },
    })
    chart.doc.destroy()
  })

  it('wraps range predicates inside nested OR groups and passes contains/icontains through to VQuery', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('dates'))
    chart.whereFilter
      .add('name', (n) => n.setOperator('icontains').setValue('50%_!'))
      .addGroup('or', (group) => {
        group.add('date', (n) => n.setDate({ type: 'range', start: '2026-03-01', end: '2026-03-31', bounds: '[]' }))
        group.add('score', (n) => n.setOperator('between').setValue({}))
      })

    expect(chart.buildVQuery()).toMatchObject({
      where: {
        op: 'and',
        conditions: [
          { field: 'name', op: 'icontains', value: '50%_!' },
          {
            op: 'or',
            conditions: [
              {
                op: 'and',
                conditions: [
                  { field: 'date', op: '>=', value: '2026-03-01' },
                  { field: 'date', op: '<', value: '2026-04-01' },
                ],
              },
            ],
          },
        ],
      },
    })
    expect(zVBIMeasureFormat.parse({ type: 'percent' })).toEqual({ type: 'percent' })
    expect(zVBIMeasureFormat.parse({})).toEqual({})
    expect(zVBIMeasureFormat.parse({ autoFormat: true })).toEqual({ autoFormat: true })
    chart.doc.destroy()
  })
})
