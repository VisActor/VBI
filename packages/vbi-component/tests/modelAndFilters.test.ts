import { describe, expect, test } from '@rstest/core'
import { createVBI } from '@visactor/vbi'

import { createChartSession } from '../src/chartSession'
import { initialFilterCondition, resolveFilterCondition, selectFilterOperator } from '../src/editor/filter-condition'
import { filterLabel, filterOperatorLabelKey } from '../src/editor/filter-labels'
import { filterEditForDrop, moveFilter, saveFilter, setFilterLogic } from '../src/editor/filter-model'
import {
  aggregates,
  missingChartChannel,
  placeBefore,
  putBinding,
  setFieldSelected,
  updateBinding,
  withoutBinding,
} from '../src/editor/model'
import { chartCsvBlob } from '../src/exportCsv'
import { translate } from '../src/i18n'
import { normalizeCsvRows, parseCsv } from '../src/query/localDataset'
import { allowsDetailRows, chartRowLimit, editedChartRowLimit, initialConfig, setDetailRows } from '../src/query/model'
import { inferFields, schemaToSourceFields, type SourceField } from '../src/query/sourceFields'

const sampleFields: SourceField[] = [
  { id: 'province', name: 'province', type: 'string' },
  { id: 'order_date', name: 'order_date', type: 'date' },
  { id: 'sales', name: 'sales', type: 'number', numericKind: 'decimal' },
  { id: 'amount', name: 'amount', type: 'number', numericKind: 'integer' },
]

describe('query model, editor bindings, filters, and CSV utilities', () => {
  test('infers field types and creates smart initial config', () => {
    const inferred = inferFields(
      ['city', 'order_date', 'qty', 'price', 'zip'],
      [
        ['Beijing', '2025-01-01', '10', '12.5', '01001'],
        ['Shanghai', '2025-01-02', '20', '9.9', '02002'],
        ['Beijing', '2025-01-03', '15', '11.2', '01001'],
      ],
    )
    expect(inferred.map((f) => [f.type, f.numericKind])).toEqual([
      ['string', undefined],
      ['date', undefined],
      ['number', 'integer'],
      ['number', 'decimal'],
      ['string', undefined],
    ])

    const fromSchema = schemaToSourceFields([
      { name: 'a', type: 'string' },
      { name: 'b', type: 'number' },
      { name: 'c', type: 'date' },
      { name: 'd', type: 'timestamp' },
    ])
    expect(fromSchema.map((f) => f.type)).toEqual(['string', 'number', 'date', 'datetime'])

    const config = initialConfig(sampleFields, [
      ['East', '2025-01-01', 100, 2],
      ['West', '2025-01-02', 200, 3],
      ['East', '2025-01-03', 150, 1],
    ])
    expect(config.chartType).toBe('column')
    expect(config.queryMode).toBe('aggregate')
    expect(config.dimensions).toHaveLength(1)
    expect(config.measures).toHaveLength(1)
  })

  test('manages bindings, ordering, detail mode, and missing channels', () => {
    let config = initialConfig(sampleFields)
    config = putBinding(config, sampleFields[3], 'measures')
    expect(config.measures).toHaveLength(2)

    config = updateBinding(config, 'measures', config.measures[0].id, { alias: 'Total Sales' })
    expect(config.measures[0].alias).toBe('Total Sales')

    const reordered = placeBefore(config.measures, config.measures[1], config.measures[0].id)
    expect(reordered[0].field).toBe('amount')

    config = setFieldSelected(config, sampleFields[1], 'dimensions', true)
    expect(config.dimensions.some((d) => d.field === 'order_date')).toBe(true)

    config = setDetailRows(config, true)
    expect(config.queryMode).toBe('detail')
    expect(allowsDetailRows(config)).toBe(true)

    const gaugeNoMeasure = { ...config, chartType: 'gauge' as const, measures: [] }
    expect(missingChartChannel(gaugeNoMeasure)).toEqual({ role: 'measures', channel: 'value' })

    const segmentNoMeasure = { ...config, chartType: 'gaugeSegment' as const, measures: [] }
    expect(missingChartChannel(segmentNoMeasure)).toEqual({ role: 'measures', channel: 'value' })

    expect(aggregates(sampleFields[2])[0]).toBe('sum')
    expect(aggregates(sampleFields[0])).not.toContain('sum')
    expect(chartRowLimit(500)).toBe(500)
    expect(editedChartRowLimit(-5, 1000)).toBe(1000)
    expect(editedChartRowLimit(250, 1000)).toBe(250)
  })

  test('resolves and formats where/having/date filters', () => {
    const t = (key: string, params?: Record<string, string | number | boolean | null | undefined>) =>
      translate('en-US', key, params)

    const dateEdit = { role: 'whereFilter' as const, field: sampleFields[1] }
    const initialDate = initialFilterCondition(dateEdit)
    expect(initialDate.operator).toBe('range')
    const resolvedRange = resolveFilterCondition(dateEdit, { ...initialDate, from: '2025-01-01', to: '2025-01-31' })
    expect(resolvedRange.condition?.op).toBe('date')

    const relativeDraft = selectFilterOperator(initialDate, 'last')
    const resolvedRelative = resolveFilterCondition(dateEdit, { ...relativeDraft, amount: '7', unit: 'day' })
    expect(resolvedRelative.condition?.op).toBe('date')
    expect(filterOperatorLabelKey('range')).toBe('sql_vq_date_range')
    expect(filterOperatorLabelKey('=')).toBe('sql_vq_op_eq')

    let config = initialConfig(sampleFields)
    const whereNode = { id: 'f1', field: 'province', op: 'in', value: ['Beijing', 'Shanghai'] } as any
    config = saveFilter(config, { role: 'whereFilter', field: sampleFields[0] }, whereNode)
    expect(config.whereFilter.conditions).toHaveLength(1)
    expect(filterLabel(whereNode, sampleFields[0], t)).toContain('2 values')

    config = setFilterLogic(config, 'whereFilter', 'or')
    expect(config.whereFilter.op).toBe('or')

    const dropEdit = filterEditForDrop(config, 'havingFilter', sampleFields[2], {
      fieldId: 'sales',
      from: 'measures',
      bindingId: config.measures[0].id,
    })
    expect(dropEdit.aggregate?.func).toBe('sum')

    const whereNode2 = { id: 'f2', field: 'province', op: '=', value: 'Guangzhou' } as any
    config = saveFilter(config, { role: 'whereFilter', field: sampleFields[0] }, whereNode2)
    config = moveFilter(config, 'whereFilter', 'f2', 'f1')
    expect(config.whereFilter.conditions[0].id).toBe('f2')
    config = withoutBinding(config, 'whereFilter', 'f1')
    expect(config.whereFilter.conditions).toHaveLength(1)
  })

  test('supports chartSession undo/redo and external VBIChartBuilder synchronization', () => {
    const vbi = createVBI()
    const builder = vbi.chart.create(vbi.chart.createEmpty('demo'))
    builder.chartType.changeChartType('column')
    const session = createChartSession(builder)

    expect(session.owned).toBe(false)
    session.changeChartType('waterfall')
    expect(session.getSnapshot().config.chartType).toBe('waterfall')
    expect(builder.chartType.getChartType()).toBe('waterfall')
    expect(session.getSnapshot().canUndo).toBe(true)

    session.undo()
    expect(session.getSnapshot().config.chartType).toBe('column')
    expect(session.getSnapshot().canRedo).toBe(true)

    session.redo()
    expect(session.getSnapshot().config.chartType).toBe('waterfall')
    session.destroy()
  })

  test('parses CSV and neutralizes formula injection on CSV export', async () => {
    const parsed = parseCsv('name,sales\r\n"Alice, Inc.",120\r\n=SUM(A1),50\r\n')
    expect(parsed).toEqual([
      ['name', 'sales'],
      ['Alice, Inc.', '120'],
      ['=SUM(A1)', '50'],
    ])
    const normalized = normalizeCsvRows(parsed[0], parsed.slice(1), [
      { name: 'name', type: 'string' },
      { name: 'sales', type: 'number' },
    ])
    expect(normalized.rows[0]).toEqual(['Alice, Inc.', 120])

    const blob = await chartCsvBlob(
      [
        { id: 'name', label: 'Name' },
        { id: 'sales', label: 'Sales' },
      ],
      [{ name: '=CMD()', sales: 42 }],
    )
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(reader.error)
      reader.readAsText(blob)
    })
    expect(text).toContain('"\'=CMD()"')
    expect(text).toContain('"42"')
  })
})
