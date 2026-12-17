import { describe, expect, test } from '@rstest/core'
import { createVBI } from '@visactor/vbi'

import { createChartSession } from '../src/chart-editor/chartSession'
import {
  initialFilterCondition,
  resolveFilterCondition,
  selectFilterOperator,
} from '../src/visual-query/filter-condition'
import { filterLabel, filterOperatorLabelKey } from '../src/visual-query/filter-labels'
import { filterEditForDrop, moveFilter, saveFilter, setFilterLogic } from '../src/visual-query/filter-model'
import {
  aggregates,
  missingChartChannel,
  placeBefore,
  putBinding,
  setFieldSelected,
  updateBinding,
  withoutBinding,
} from '../src/visual-query/model'
import { chartCsvBlob } from '../src/chart-editor/exportCsv'
import { translate } from '../src/i18n'
import { openEngine } from '../src/query/engine'
import { createSupermarketDemoConfig, normalizeCsvRows, parseCsv, parseCsvAsync, supermarketSchema } from '../src/query'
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

    // Built-in supermarket demo config picks meaningful dimensions/measures + nested whereFilter group + havingFilter
    const supermarketFields = schemaToSourceFields(supermarketSchema)
    const demoConfig = createSupermarketDemoConfig(supermarketFields)
    expect(demoConfig.chartType).toBe('columnParallel')
    expect(demoConfig.dimensions.map((d) => d.field)).toEqual(['area', 'product_type'])
    expect(demoConfig.measures.map((m) => m.field)).toEqual(['sales'])
    expect(demoConfig.whereFilter.conditions).toHaveLength(3)
    expect(demoConfig.whereFilter.conditions[1]).toMatchObject({ id: 'wg_demo_priority', op: 'or' })
    expect(demoConfig.havingFilter.conditions).toHaveLength(2)
    expect(createSupermarketDemoConfig(sampleFields).chartType).toBe('column')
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
    expect(filterOperatorLabelKey('>', 'date')).toBe('sql_vq_date_after')
    expect(filterOperatorLabelKey('>=', 'date')).toBe('sql_vq_date_on_or_after')
    expect(filterOperatorLabelKey('<', 'date')).toBe('sql_vq_date_before')
    expect(filterOperatorLabelKey('<=', 'date')).toBe('sql_vq_date_on_or_before')
    expect(
      filterLabel({ id: 'd1', field: 'order_date', op: '>', value: '2025-01-01' } as any, sampleFields[1], t),
    ).toBe('order_date After 2025-01-01')

    // Curated BI operator groups by field type (no numeric/SQL-LIKE clutter on strings, preserves legacy DSL ops)
    const textResolved = resolveFilterCondition(
      { role: 'whereFilter', field: sampleFields[0] },
      initialFilterCondition({ role: 'whereFilter', field: sampleFields[0] }),
    )
    expect(textResolved.optionGroups).toEqual([
      ['=', '!=', 'in', 'not in'],
      ['icontains', 'not icontains'],
      ['is null', 'is not null'],
    ])
    const legacyTextResolved = resolveFilterCondition(
      { role: 'whereFilter', field: sampleFields[0], item: { id: 'l1', field: 'province', op: 'ilike', value: '%B%' } },
      initialFilterCondition({
        role: 'whereFilter',
        field: sampleFields[0],
        item: { id: 'l1', field: 'province', op: 'ilike', value: '%B%' },
      }),
    )
    expect(legacyTextResolved.options).toContain('ilike')

    const numberResolved = resolveFilterCondition(
      { role: 'whereFilter', field: sampleFields[2] },
      initialFilterCondition({ role: 'whereFilter', field: sampleFields[2] }),
    )
    expect(numberResolved.optionGroups).toEqual([
      ['=', '!=', '>', '>=', '<', '<='],
      ['between', 'not between'],
      ['is null', 'is not null'],
    ])
    expect(resolvedRange.optionGroups).toEqual([
      ['range', 'last', 'next', 'current'],
      ['=', '!=', '>', '>=', '<', '<='],
      ['is null', 'is not null'],
    ])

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

    // parseCsvAsync handles both small (<64KB) and large (>=64KB) payloads identically to parseCsv
    expect(await parseCsvAsync('a,b\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
    const largeCsv = `col_a,col_b\n${'hello_world,1234567890\n'.repeat(3500)}`
    expect(largeCsv.length).toBeGreaterThan(64 * 1024)
    const parsedLarge = await parseCsvAsync(largeCsv)
    expect(parsedLarge).toHaveLength(3501)
    expect(parsedLarge[0]).toEqual(['col_a', 'col_b'])
    expect(parsedLarge[3500]).toEqual(['hello_world', '1234567890'])
  })

  test('openEngine caches query results (LRU) and deduplicates/caches filter value lookups', async () => {
    const engine = await openEngine(sampleFields, [
      ['Beijing', '2025-01-01', 100, 2],
      ['Shanghai', '2025-01-02', 200, 3],
      ['Beijing', '2025-01-03', 150, 1],
    ])
    try {
      // Concurrent identical filter value lookups deduplicate into one promise and populate LRU cache
      const [first, second] = await Promise.all([
        engine.searchFilterValues({ fieldId: 'province', search: '' }),
        engine.searchFilterValues({ fieldId: 'province', search: '' }),
      ])
      expect(first).toEqual(['Beijing', 'Shanghai'])
      expect(second).toBe(first)

      // Subsequent lookup returns cached reference immediately
      const cached = await engine.searchFilterValues({ fieldId: 'province', search: '' })
      expect(cached).toBe(first)

      // Query LRU cache keeps multiple recent chart configs warm (e.g. toggling between chart types / filters)
      const baseConfig = initialConfig(sampleFields)
      const colResult = await engine.query(baseConfig, { theme: 'light', locale: 'zh-CN' })
      const barResult = await engine.query({ ...baseConfig, chartType: 'bar' }, { theme: 'light', locale: 'zh-CN' })
      const colAgain = await engine.query(baseConfig, { theme: 'light', locale: 'zh-CN' })
      expect(colResult.seed.dataset).toHaveLength(2)
      expect(barResult.seed.dataset).toHaveLength(2)
      expect(colAgain.seed.dataset).toEqual(colResult.seed.dataset)
    } finally {
      await engine.close()
    }
  })
})
