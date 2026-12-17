import { describe, expect, rs, test } from '@rstest/core'
import { createVBI } from '@visactor/vbi'
import { VQuery, type DatasetColumn } from '@visactor/vquery'
import { openEngine } from '../src/query/engine'
import { buildRenderSpec } from '../src/render/spec'

const registerChartModule = rs.fn()
const listTableUpdateOption = rs.fn(async () => {})
const listTableExportImg = rs.fn(() => 'data:image/png;base64,table')
const listTableRelease = rs.fn()
const listTableInstances: unknown[] = []

rs.mock('@visactor/vtable', () => {
  class MockListTable {
    options: unknown
    constructor(_container: HTMLElement, options: unknown) {
      this.options = options
      listTableInstances.push(this)
    }
    on(event: string, listener: () => void) {
      if (event === 'initialized') {
        queueMicrotask(listener)
      }
      return 1
    }
    off() {}
    updateOption = listTableUpdateOption
    exportImg = listTableExportImg
    release = listTableRelease
  }

  return {
    ListTable: MockListTable,
    PivotTable: MockListTable,
    PivotChart: MockListTable,
    register: {
      chartModule: registerChartModule,
    },
  }
})

describe('table renderer vchart module registration and VBI profile integration', () => {
  test('registers vchart module on demand for list tables with profile chart columns', async () => {
    registerChartModule.mockClear()
    listTableUpdateOption.mockClear()
    listTableRelease.mockClear()
    listTableInstances.length = 0

    const { createTable } = await import('../src/render/table')
    const host = document.createElement('div')

    // Plain list table does not trigger vchart registration
    const plainSurface = await createTable(host, 'list', {
      columns: [{ field: 'name', title: 'Name' }],
      records: [{ name: 'A' }],
    } as any)
    expect(registerChartModule).not.toHaveBeenCalled()

    // Updating the same list table to include a nested profile chart column triggers registration
    await plainSurface.update({
      columns: [
        {
          title: 'Metrics',
          columns: [{ field: 'sales', title: 'Sales', chartModule: 'vchart' }],
        },
      ],
      records: [{ sales: 10 }],
    } as any)
    expect(registerChartModule).toHaveBeenCalledTimes(1)
    expect(registerChartModule.mock.calls[0][0]).toBe('vchart')
    expect(listTableUpdateOption).toHaveBeenCalledTimes(1)
    expect(plainSurface.png()).toBe('data:image/png;base64,table')
    plainSurface.release()
    expect(listTableRelease).toHaveBeenCalledTimes(1)

    // Initial render with chartModule: 'vchart' registers immediately before ListTable construction
    registerChartModule.mockClear()
    const profileSurface = await createTable(host, 'list', {
      columns: [{ field: 'sales', title: 'Sales', chartModule: 'vchart' }],
      records: [{ sales: 10 }],
    } as any)
    expect(registerChartModule).toHaveBeenCalledTimes(1)
    profileSurface.release()
  })

  test('auto-injects table profile from VBI into VSeed render spec without UI overrides', async () => {
    const connectorId = 'vbi-component-table-profile-test'
    const schema: DatasetColumn[] = [
      { name: 'region', type: 'string' },
      { name: 'sales', type: 'number' },
    ]
    const engine = new VQuery()
    await engine.createDataset(connectorId, schema, {
      type: 'json',
      rawDataset: [
        { region: 'East', sales: 100 },
        { region: 'East', sales: 200 },
        { region: 'West', sales: 150 },
        { region: 'North', sales: null },
      ],
    })
    const dataset = await engine.connectDataset(connectorId)
    const vbi = createVBI()
    vbi.connectors.register(connectorId, {
      discoverSchema: async () => schema,
      query: async ({ queryDSL }) => ({ dataset: (await dataset.query(queryDSL)).dataset }),
    })

    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    chart.queryMode.setMode('detail')
    chart.dimensions.add('region', (node) => node.setAlias('Region'))
    chart.measures.add('sales', (node) => node.setAlias('Sales'))

    try {
      const seed = await chart.buildVSeed()
      expect(seed.chartType).toBe('table')
      expect((seed as any).profile).toMatchObject({
        rowCount: 4,
      })

      const rendered = await buildRenderSpec(seed, 'light', 'en-US')
      expect(rendered.kind).toBe('list')
      const spec = rendered.spec as any
      expect(typeof spec.customComputeRowHeight).toBe('function')
      expect(spec.customComputeRowHeight({ row: 1, table: {} })).toBe(86)
      const salesCol = spec.columns.find((col: any) => col.title === 'Sales')
      expect(salesCol.chartModule).toBe('vchart')
      expect(salesCol.chartSpec.type).toBe('bar')
    } finally {
      chart.doc.destroy()
      vbi.connectors.unregister(connectorId)
      await dataset.disconnect()
      await engine.close()
    }
  })

  test('openEngine populates table profile through registered VBI connector for ChartEditor standalone mode', async () => {
    const engine = await openEngine(
      [
        { id: 'delivery_method', name: 'delivery_method', type: 'string' },
        { id: 'sales', name: 'sales', type: 'number' },
      ],
      [
        ['一级', 100],
        ['二级', 200],
        ['标准级', 300],
      ],
    )
    try {
      const output = await engine.query(
        {
          chartType: 'table',
          queryMode: 'aggregate',
          dimensions: [{ id: 'd1', field: 'delivery_method', alias: 'delivery_method' }],
          measures: [{ id: 'm1', field: 'sales', alias: 'sales', aggregate: { func: 'sum' } }],
          calculations: [],
          whereFilter: { id: 'root', op: 'and', conditions: [] },
          havingFilter: { id: 'root', op: 'and', conditions: [] },
          limit: 1000,
        },
        { theme: 'light', locale: 'zh-CN' },
      )
      expect((output.seed as any).profile).toMatchObject({
        rowCount: 3,
        columns: {
          d1: { type: 'string', validCount: 3, distinctCount: 3 },
          m1: { type: 'number', validCount: 3, min: 100, max: 300 },
        },
      })
    } finally {
      await engine.close()
    }
  })
})
