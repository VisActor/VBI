import { rs } from '@rstest/core'
import * as Y from 'yjs'
import {
  createEmptyDashboard,
  createVBI,
  getAvailableChartTypes,
  getMissingRequiredChannels,
  getRecommendedDimensionEncodingsForChartType,
  getRecommendedMeasureEncodingsForChartType,
  getRequiredChannelsForChartType,
  getSupportedAggregatesForFieldType,
  getSupportedDimensionEncodingsForChartType,
  getSupportedMeasureEncodingsForChartType,
  zVBIChartCalculation,
  zVBIChartDSL,
  zVBIDashboardDSL,
  zVBIInsightDSL,
  zVBIQueryDSL,
  zVBIWhereGroup,
} from '@visactor/vbi'
import { reapplyMeasureEncodings } from 'src/chart-builder/features/chart-type/reapply-measure-encodings'
import { VQuery, type DatasetColumn } from '@visactor/vquery'

const connectorId = 'p1-capabilities-ds'
const schema: DatasetColumn[] = [
  { name: 'region', type: 'string' },
  { name: 'channel', type: 'string' },
  { name: 'sales', type: 'number' },
  { name: 'cost', type: 'number' },
]
const rows = [
  { region: 'East', channel: 'iOS', sales: 100, cost: 40 },
  { region: 'East', channel: 'Android', sales: 60, cost: 30 },
  { region: 'West', channel: 'iOS', sales: 80, cost: 20 },
  { region: 'West', channel: 'Android', sales: 40, cost: 20 },
]

async function createConnectedVBI() {
  const engine = new VQuery()
  await engine.createDataset(connectorId, schema, { type: 'json', rawDataset: rows })
  const dataset = await engine.connectDataset(connectorId)
  const vbi = createVBI()
  vbi.connectors.register(connectorId, {
    discoverSchema: async () => schema,
    query: async ({ queryDSL }) => ({ dataset: (await dataset.query(queryDSL)).dataset }),
  })
  return {
    vbi,
    dispose: async () => {
      vbi.connectors.unregister(connectorId)
      await dataset.disconnect()
      await engine.close()
    },
  }
}

describe('P1.1: calculation encoding/format, conditional measure.where, and detail mode', () => {
  it('supports encoding and format on chart calculations and strips them from query DSL', async () => {
    const { vbi, dispose } = await createConnectedVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    try {
      chart.chartType.changeChartType('dualAxis')
      chart.dimensions.add('region', (d) => d.setAlias('Region'), { id: 'd_region' })
      chart.measures.add('sales', (m) => m.setAlias('Sales').setEncoding('primaryYAxis'), { id: 'm_sales' })
      chart.measures.add('cost', (m) => m.setAlias('Cost').setEncoding('primaryYAxis'), { id: 'm_cost' })
      chart.calculations.add(
        '(m_sales - m_cost) / m_sales',
        (c) => {
          c.setAlias('Margin').setEncoding('secondaryYAxis').setFormat({ type: 'percent', fractionDigits: 1 })
          expect(c.getAlias()).toBe('Margin')
          expect(c.getEncoding()).toBe('secondaryYAxis')
          expect(c.getFormat()).toEqual({ type: 'percent', fractionDigits: 1 })
        },
        { id: 'c_margin' },
      )
      chart.calculations.add(
        'm_sales - m_cost + ?',
        (c) =>
          c
            .setAlias('Profit')
            .setExpression('m_sales - m_cost + ?', [10])
            .setEncoding('tooltip')
            .setFormat({ autoFormat: true })
            .setSort({ order: 'desc' }),
        { id: 'c_profit' },
      )

      const queryDSL = chart.buildVQuery()
      expect(queryDSL.select).toHaveLength(3)

      const seed = await chart.buildVSeed()
      const marginMeasure = seed.measures?.find((item: any) => item.id === 'c_margin')
      const profitMeasure = seed.measures?.find((item: any) => item.id === 'c_profit')
      expect(marginMeasure).toMatchObject({
        id: 'c_margin',
        alias: 'Margin',
        encoding: 'secondaryYAxis',
        autoFormat: false,
        numFormat: { type: 'percent', fractionDigits: 1 },
      })
      expect(profitMeasure).toMatchObject({
        id: 'c_profit',
        alias: 'Profit',
        encoding: 'tooltip',
        autoFormat: true,
      })

      // Switching chartType transitions encoded calculations cleanly: incompatible secondaryYAxis -> angle, compatible tooltip preserved
      chart.chartType.changeChartType('pie')
      expect(chart.calculations.find((c) => c.getId() === 'c_margin')?.getEncoding()).toBe('angle')
      expect(chart.calculations.find((c) => c.getId() === 'c_profit')?.getEncoding()).toBe('tooltip')

      chart.calculations.update('c_margin', (c) => {
        c.clearEncoding().clearFormat()
        expect(c.getEncoding()).toBeUndefined()
        expect(c.getFormat()).toBeUndefined()
      })
      // Unencoded calculations remain unencoded when resetting encodings on chart type switch
      chart.chartType.changeChartType('pie', { resetEncodings: true })
      expect(chart.calculations.find((c) => c.getId() === 'c_profit')?.getEncoding()).toBe('angle')
      expect(chart.calculations.find((c) => c.getId() === 'c_margin')?.getEncoding()).toBeUndefined()
      const rawDoc = new Y.Doc()
      reapplyMeasureEncodings(rawDoc.getMap('dsl'), 'column')
      rawDoc.destroy()
      expect(zVBIChartDSL.parse(chart.build()).calculations).toHaveLength(2)
    } finally {
      chart.doc.destroy()
      await dispose()
    }
  })

  it('compiles and executes conditional measure.where -> VQuery SelectItem.when', async () => {
    const { vbi, dispose } = await createConnectedVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    try {
      chart.dimensions.add('region', (d) => d.setAlias('Region'), { id: 'd_region' })
      chart.measures.add(
        'sales',
        (m) => {
          m.setAlias('iOS Sales').setWhere({
            id: 'mw_1',
            op: 'and',
            conditions: [{ id: 'c1', field: 'channel', op: '=', value: 'iOS' }],
          })
          expect(m.getWhere()?.conditions).toHaveLength(1)
        },
        { id: 'm_ios' },
      )
      chart.measures.add(
        'sales',
        (m) => m.setAlias('All Sales').setWhere({ id: 'mw_empty', op: 'and', conditions: [] }),
        { id: 'm_all' },
      )

      const compiled = chart.buildVQuery()
      expect(compiled.select[0]).toMatchObject({
        field: 'sales',
        alias: 'm_ios',
        aggr: { func: 'sum' },
        when: { op: 'and', conditions: [{ field: 'channel', op: '=', value: 'iOS' }] },
      })
      expect(compiled.select[1]).not.toHaveProperty('when')

      const result = await chart.query()
      expect(result.dataset).toEqual([
        { d_region: 'East', m_ios: 100, m_all: 160 },
        { d_region: 'West', m_ios: 80, m_all: 120 },
      ])

      const whereSnapshot = chart.measures.find((m) => m.getId() === 'm_ios')?.getWhere()
      whereSnapshot?.conditions.push({ id: 'mutated', field: 'region', op: '=', value: 'West' })
      expect(chart.measures.find((m) => m.getId() === 'm_ios')?.getWhere()?.conditions).toHaveLength(1)

      // Detail mode also forwards measure.where -> SelectItem.when
      chart.queryMode.setMode('detail')
      const detailResult = await chart.query()
      expect(detailResult.dataset).toEqual([
        { m_ios: 100, m_all: 160 - 60, d_region: 'East' },
        { m_ios: null, m_all: 60, d_region: 'East' },
        { m_ios: 80, m_all: 80, d_region: 'West' },
        { m_ios: null, m_all: 40, d_region: 'West' },
      ])
      chart.queryMode.setMode('aggregate')

      // OR group with date range inside measure.where must keep date bounds wrapped in AND
      chart.measures.update('m_ios', (m) =>
        m.setWhere({
          id: 'mw_or',
          op: 'or',
          conditions: [
            {
              id: 'c_date',
              field: 'order_date',
              op: 'date',
              value: { type: 'range', start: '2025-01-01', end: '2025-02-01' },
            },
            { id: 'c_ios', field: 'channel', op: '=', value: 'iOS' },
          ],
        }),
      )
      expect(chart.buildVQuery().select[0]).toMatchObject({
        when: {
          op: 'or',
          conditions: [
            {
              op: 'and',
              conditions: [
                { field: 'order_date', op: '>=', value: '2025-01-01' },
                { field: 'order_date', op: '<', value: '2025-02-01' },
              ],
            },
            { field: 'channel', op: '=', value: 'iOS' },
          ],
        },
      })

      chart.measures.update('m_ios', (m) => {
        m.clearWhere()
        expect(m.getWhere()).toBeUndefined()
      })
      expect(chart.buildVQuery().select[0]).not.toHaveProperty('when')
    } finally {
      chart.doc.destroy()
      await dispose()
    }
  })
})

describe('P1.2: static chart metadata and exported Zod schemas', () => {
  it('exposes static chart metadata helpers without creating a Yjs document', () => {
    const types = getAvailableChartTypes()
    expect(types).toContain('boxPlot')
    expect(types).toContain('histogram')
    expect(types).toContain('scatter')
    expect(types).toContain('waterfall')
    expect(types).toContain('gauge')
    expect(types).toContain('gaugeSegment')
    expect(getSupportedDimensionEncodingsForChartType('column')).toContain('xAxis')
    expect(getRecommendedDimensionEncodingsForChartType('column', 2)).toEqual(['xAxis', 'color'])
    expect(getSupportedMeasureEncodingsForChartType('dualAxis')).toContain('secondaryYAxis')
    expect(getRecommendedMeasureEncodingsForChartType('dualAxis', 2)).toEqual(['primaryYAxis', 'secondaryYAxis'])

    expect(getRequiredChannelsForChartType('scatter')).toEqual({ dimensions: [], measures: ['xAxis', 'yAxis'] })
    expect(getRequiredChannelsForChartType('heatmap')).toEqual({
      dimensions: ['xAxis', 'yAxis'],
      measures: ['color'],
    })
    expect(getRequiredChannelsForChartType('table')).toEqual({ dimensions: [], measures: [] })
    expect(getRequiredChannelsForChartType('waterfall')).toEqual({ dimensions: [], measures: [] })
    expect(getSupportedDimensionEncodingsForChartType('gauge')).toEqual(['color', 'detail', 'tooltip', 'row', 'column'])
    expect(getSupportedMeasureEncodingsForChartType('gauge')).toEqual([
      'value',
      'min',
      'max',
      'detail',
      'color',
      'tooltip',
    ])
    expect(getRequiredChannelsForChartType('gauge')).toEqual({ dimensions: [], measures: ['value'] })
    expect(getRequiredChannelsForChartType('gaugeSegment')).toEqual({ dimensions: [], measures: ['value'] })
    expect(getSupportedMeasureEncodingsForChartType('gaugeSegment')).toEqual([
      'value',
      'min',
      'max',
      'detail',
      'color',
      'tooltip',
    ])
    expect(getMissingRequiredChannels('gauge', {})).toEqual({ dimensions: [], measures: ['value'] })
    expect(getMissingRequiredChannels('gauge', { measures: [{ encoding: 'value' }] })).toEqual({
      dimensions: [],
      measures: [],
    })

    expect(
      getMissingRequiredChannels('heatmap', {
        dimensions: [{ encoding: 'xAxis' }, { encoding: 'yAxis' }],
        measures: [{ encoding: 'color' }],
      }),
    ).toEqual({ dimensions: [], measures: [] })
    expect(
      getMissingRequiredChannels('dualAxis', {
        measures: [{ encoding: 'primaryYAxis' }],
        calculations: [{ encoding: 'secondaryYAxis' }],
      }),
    ).toEqual({ dimensions: [], measures: [] })
    expect(getMissingRequiredChannels('sankey', {})).toEqual({
      dimensions: ['source', 'target'],
      measures: ['size'],
    })
    expect(getMissingRequiredChannels('hierarchySankey', {})).toEqual({
      dimensions: ['hierarchy'],
      measures: ['size'],
    })
    expect(
      getMissingRequiredChannels('boxPlot', {
        measures: [
          { encoding: 'min' },
          { encoding: 'q1' },
          { encoding: 'median' },
          { encoding: 'q3' },
          { encoding: 'max' },
        ],
      }),
    ).toEqual({ dimensions: [], measures: [] })
    expect(
      getMissingRequiredChannels('boxPlot', {
        measures: [{ encoding: 'q1' }],
      }),
    ).toEqual({ dimensions: [], measures: ['value'] })
    expect(
      getMissingRequiredChannels('histogram', {
        measures: [{ encoding: 'x0' }, { encoding: 'x1' }, { encoding: 'yAxis' }],
      }),
    ).toEqual({ dimensions: [], measures: [] })
    expect(
      getMissingRequiredChannels('histogram', {
        measures: [{ encoding: 'x0' }, { encoding: 'x1' }],
      }),
    ).toEqual({ dimensions: [], measures: ['value'] })

    // Invariant: every required channel for every chart type must be a supported channel for that chart type
    for (const chartType of types) {
      const required = getRequiredChannelsForChartType(chartType)
      const supportedDims = getSupportedDimensionEncodingsForChartType(chartType)
      const supportedMeasures = getSupportedMeasureEncodingsForChartType(chartType)
      for (const dimChannel of required.dimensions) {
        expect(supportedDims).toContain(dimChannel)
      }
      for (const meaChannel of required.measures) {
        expect(supportedMeasures).toContain(meaChannel)
      }
    }

    expect(getSupportedAggregatesForFieldType('number').dimension).toEqual([])
    expect(getSupportedAggregatesForFieldType('number').measure).toContain('sum')
    expect(getSupportedAggregatesForFieldType('number').measure).toContain('quantile')
    expect(getSupportedAggregatesForFieldType('string').measure).toEqual(['count', 'countDistinct', 'min', 'max'])
    expect(getSupportedAggregatesForFieldType('date').dimension).toContain('toDay')
    expect(getSupportedAggregatesForFieldType('datetime').dimension).toContain('toHour')
    expect(getSupportedAggregatesForFieldType('timestamp').dimension).toContain('toSecond')
  })

  it('exports complete Zod schemas for chart, query, dashboard, and insight DSLs', () => {
    expect(zVBIChartCalculation.parse({ id: 'c1', alias: 'A', expr: 'm1 + 1', encoding: 'yAxis' }).encoding).toBe(
      'yAxis',
    )
    expect(zVBIWhereGroup.parse({ id: 'root', op: 'and', conditions: [] }).op).toBe('and')
    expect(zVBIQueryDSL.safeParse({ connectorId: 'c', dimensions: [], measures: [], version: 0 }).success).toBe(true)
    expect(
      zVBIChartDSL.safeParse({
        connectorId: 'c',
        chartType: 'table',
        dimensions: [],
        measures: [],
        theme: 'light',
        locale: 'zh-CN',
        version: 0,
      }).success,
    ).toBe(true)
    expect(zVBIInsightDSL.safeParse({ content: 'hello', version: 0 }).success).toBe(true)
    expect(zVBIDashboardDSL.safeParse(createEmptyDashboard()).success).toBe(true)
  })
})

describe('P1.4: atomic Builder operations, move, transact, subscribe, and replaceDSL', () => {
  it('supports custom ids, move, setField, clearEncoding, clearValue, and getters across builders', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    try {
      chart.dimensions.add('region', (d) => d.setAlias('R'), { id: 'd1' })
      chart.dimensions.add('channel', (d) => d.setAlias('C'), { id: 'd2' })
      chart.dimensions.move('d2', 0)
      chart.dimensions.move('d2', 0) // no-op same index
      chart.dimensions.move('d2', Number.NaN) // no-op NaN
      chart.dimensions.move('d2', 1.9) // truncates fractional index to 1
      expect(chart.dimensions.findAll().map((d) => d.getId())).toEqual(['d1', 'd2'])
      chart.dimensions.move('d2', 0)
      chart.dimensions.move('missing', 0) // no-op missing id
      expect(chart.dimensions.findAll().map((d) => d.getId())).toEqual(['d2', 'd1'])
      // Empty string id falls back to generated UUID consistently
      chart.calculations.add('m1 + 2', (c) => c.setAlias('AutoId'), { id: '' })
      expect(chart.calculations.findAll()[0].getId()).not.toBe('')
      chart.calculations.remove(chart.calculations.findAll()[0].getId())
      chart.dimensions.update('d2', (d) => {
        d.setField('region').setAggregate({ func: 'toDay' }).clearEncoding()
        expect(d.getField()).toBe('region')
        expect(d.getAlias()).toBe('C')
        expect(d.getAggregate()).toEqual({ func: 'toDay' })
        expect(d.getEncoding()).toBeUndefined()
      })

      chart.measures.add('sales', (m) => m.setAlias('S'), { id: 'm1' })
      chart.measures.add('cost', (m) => m.setAlias('K'), { id: 'm2' })
      chart.measures.move('m2', 0)
      expect(chart.measures.findAll().map((m) => m.getId())).toEqual(['m2', 'm1'])
      chart.measures.update('m2', (m) => {
        m.setField('sales').clearEncoding()
        expect(m.getField()).toBe('sales')
        expect(m.getAlias()).toBe('K')
        expect(m.getAggregate()).toEqual({ func: 'sum' })
        expect(m.getEncoding()).toBeUndefined()
      })

      const calcSpy = rs.fn()
      const stopCalc = chart.calculations.observe(calcSpy)
      chart.calculations.add('m1 + 1', (c) => c.setAlias('C1'), { id: 'c1' })
      chart.calculations.add('m2 + 1', (c) => c.setAlias('C2'), { id: 'c2' })
      chart.calculations.move('c2', 0)
      expect(chart.calculations.findAll().map((c) => c.getId())).toEqual(['c2', 'c1'])
      expect(calcSpy).toHaveBeenCalled()
      stopCalc()

      chart.whereFilter.add('region', (w) => w.setOperator('=').setValue('East'), { id: 'w1' })
      chart.whereFilter.addGroup(
        'or',
        (g) => {
          g.add('channel', (w) => w.setOperator('=').setValue('iOS'), { id: 'wg_1' })
          g.addGroup('and', (nested) => nested.add('sales', (w) => w.setOperator('>').setValue(10), { id: 'wn_1' }), {
            id: 'wg_nested',
          })
          g.move('wg_nested', 0)
          expect(g.toJSON().conditions.map((c) => c.id)).toEqual(['wg_nested', 'wg_1'])
        },
        { id: 'w_group' },
      )
      chart.whereFilter.move('w_group', 0)
      expect(chart.whereFilter.toJSON().conditions.map((c) => c.id)).toEqual(['w_group', 'w1'])
      chart.whereFilter.update('w1', (w) => {
        expect(w.getValue()).toBe('East')
        w.clearValue()
        expect(w.getValue()).toBeUndefined()
      })

      chart.havingFilter.add('sales', (h) => h.setOperator('>').setValue(10), { id: 'h1' })
      chart.havingFilter.addGroup(
        'or',
        (g) => {
          g.add('cost', (h) => h.setOperator('<').setValue(50), { id: 'hg_1' })
          g.addGroup('and', (nested) => nested.add('sales', (h) => h.setOperator('>').setValue(5), { id: 'hn_1' }), {
            id: 'hg_nested',
          })
          g.move('hg_nested', 0)
          expect(g.toJSON().conditions.map((c) => c.id)).toEqual(['hg_nested', 'hg_1'])
        },
        { id: 'h_group' },
      )
      chart.havingFilter.move('h_group', 0)
      expect(chart.havingFilter.toJSON().conditions.map((c) => c.id)).toEqual(['h_group', 'h1'])
      chart.havingFilter.update('h1', (h) => {
        h.setField('cost')
        expect(h.getField()).toBe('cost')
        expect(h.getValue()).toBe(10)
        h.clearValue()
        expect(h.getValue()).toBeUndefined()
      })
    } finally {
      chart.doc.destroy()
    }
  })

  it('notifies subscribe() after transaction with accurate undo/redo state and supports transact + replaceDSL', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    const query = vbi.query.create(vbi.query.createEmpty(connectorId))
    try {
      const states: Array<{ chartType: string; canUndo: boolean; canRedo: boolean }> = []
      const unsubscribe = chart.subscribe(({ dsl, canUndo, canRedo }) => {
        states.push({ chartType: dsl.chartType, canUndo, canRedo })
      })

      chart.transact(() => {
        chart.chartType.changeChartType('column')
        chart.dimensions.add('region', (d) => d.setAlias('Region'), { id: 'd1' })
        chart.measures.add('sales', (m) => m.setAlias('Sales'), { id: 'm1' })
      })
      expect(states).toHaveLength(1)
      expect(states[0]).toEqual({ chartType: 'column', canUndo: true, canRedo: false })

      chart.replaceDSL({
        uuid: chart.getUUID(),
        connectorId,
        chartType: 'line',
        dimensions: [{ id: 'd2', field: 'channel', alias: 'Channel', encoding: 'xAxis' }],
        measures: [{ id: 'm2', field: 'cost', alias: 'Cost', encoding: 'yAxis', aggregate: { func: 'avg' } }],
        calculations: [{ id: 'c1', alias: 'Double', expr: 'm2 * 2', encoding: 'yAxis' }],
        whereFilter: { id: 'root', op: 'or', conditions: [{ id: 'f1', field: 'region', op: '=', value: 'East' }] },
        havingFilter: { id: 'root', op: 'and', conditions: [] },
        theme: 'dark',
        locale: 'en-US',
        limit: 50,
        queryMode: 'detail',
        version: 1,
      })
      expect(states).toHaveLength(2)
      expect(states[1]).toEqual({ chartType: 'line', canUndo: true, canRedo: false })
      expect(chart.build().limit).toBe(50)
      expect(chart.build().queryMode).toBe('detail')

      // No-op transaction and unrelated Y.Map edits must not notify subscribers
      chart.transact(() => {})
      chart.doc.getMap('unrelated').set('k', 'v')
      expect(states).toHaveLength(2)

      // Replace again clearing optional limit & queryMode
      chart.replaceDSL({
        connectorId,
        chartType: 'table',
        dimensions: [],
        measures: [],
        theme: 'light',
        locale: 'zh-CN',
        version: 0,
      })
      expect(states).toHaveLength(3)
      expect(chart.build().limit).toBeUndefined()
      expect(chart.build().queryMode).toBeUndefined()

      // undo, redo, and clear each fire exactly once (empty clear fires 0 times)
      chart.undoManager.undo()
      expect(chart.chartType.getChartType()).toBe('line')
      expect(states).toHaveLength(4)
      expect(states[3]).toEqual({ chartType: 'line', canUndo: true, canRedo: true })

      chart.undoManager.redo()
      expect(chart.chartType.getChartType()).toBe('table')
      expect(states).toHaveLength(5)
      expect(states[4]).toEqual({ chartType: 'table', canUndo: true, canRedo: false })

      chart.undoManager.clear()
      expect(states).toHaveLength(6)
      expect(states[5]).toEqual({ chartType: 'table', canUndo: false, canRedo: false })

      chart.undoManager.clear()
      expect(states).toHaveLength(6)

      unsubscribe()
      const countBefore = states.length
      chart.limit.setLimit(10)
      expect(states).toHaveLength(countBefore)

      // Also verify VBIQueryBuilder.replaceDSL
      query.replaceDSL({
        uuid: query.getUUID(),
        connectorId,
        dimensions: [{ id: 'qd1', field: 'region', alias: 'Region' }],
        measures: [{ id: 'qm1', field: 'sales', alias: 'Sales', aggregate: { func: 'sum' } }],
        calculations: [{ id: 'qc1', alias: 'X', expr: 'qm1 + 1' }],
        limit: 20,
        queryMode: 'detail',
        version: 1,
      })
      expect(query.build().limit).toBe(20)
      expect(query.build().queryMode).toBe('detail')
      query.replaceDSL({
        connectorId,
        dimensions: [],
        measures: [],
        version: 0,
      })
      expect(query.build().limit).toBeUndefined()
      expect(query.build().queryMode).toBeUndefined()
    } finally {
      chart.doc.destroy()
      query.doc.destroy()
    }
  })
})
