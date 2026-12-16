import { rs } from '@rstest/core'
import { createVBI, type VBIQueryProps } from '@visactor/vbi'
import { VQuery, type DatasetColumn } from '@visactor/vquery'
import type { Table } from '@visactor/vseed'

const connectorId = 'unit-table-vseed-profile'
const schema: DatasetColumn[] = [
  { name: 'region', type: 'string' },
  { name: 'sales', type: 'number' },
]
const rows = [
  { region: 'East', sales: 10 },
  { region: 'East', sales: 20 },
  { region: 'West', sales: 30 },
  { region: 'North', sales: 40 },
  { region: 'South', sales: null },
  { region: '', sales: 50 },
]

const cleanup: Array<() => void | Promise<void>> = []

afterEach(async () => {
  for (const dispose of cleanup.splice(0).reverse()) await dispose()
  rs.restoreAllMocks()
})

async function setup() {
  const engine = new VQuery()
  await engine.createDataset(connectorId, schema, { type: 'json', rawDataset: rows })
  const dataset = await engine.connectDataset(connectorId)
  const vbi = createVBI()
  const query = rs.fn(async ({ queryDSL }: VBIQueryProps) => ({ dataset: (await dataset.query(queryDSL)).dataset }))
  vbi.connectors.register(connectorId, { discoverSchema: async () => schema, query })
  cleanup.push(
    () => engine.close(),
    () => dataset.disconnect(),
    () => {
      vbi.connectors.unregister(connectorId)
    },
  )
  return { vbi, query }
}

describe('table VSeed strategy', () => {
  it('automatically attaches queryProfile with distinctCount for table charts while respecting limit and keeping Yjs unchanged', async () => {
    const { vbi } = await setup()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    cleanup.push(() => chart.doc.destroy())
    chart.queryMode.setMode('detail')
    chart.dimensions.add('region', (node) => node.setAlias('Region'))
    chart.measures.add('sales', (node) => node.setAlias('Sales'))
    chart.limit.setLimit(5)
    chart.undoManager.clear()

    const before = chart.encodeStateAsUpdate()
    const seed = (await chart.buildVSeed()) as Table
    const [regionDim] = chart.dimensions.findAll()
    const [salesMeasure] = chart.measures.findAll()

    expect(seed.chartType).toBe('table')
    expect(seed.dataset).toHaveLength(5)
    expect(seed.profile).toBeDefined()
    expect(seed.profile?.rowCount).toBe(5)
    expect(seed.profile?.columns[regionDim.getId()]).toMatchObject({
      type: 'string',
      validCount: 5,
      missingCount: 0,
      distinctCount: 4,
      otherCount: 1,
    })
    expect(seed.profile?.columns[salesMeasure.getId()]).toMatchObject({
      type: 'number',
      validCount: 4,
      missingCount: 1,
      min: 10,
      max: 40,
    })
    expect(chart.encodeStateAsUpdate()).toEqual(before)
    expect(chart.undoManager.canUndo()).toBe(false)
  })

  it('does not query profile for non-table charts', async () => {
    const { vbi, query } = await setup()
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    cleanup.push(() => chart.doc.destroy())
    chart.chartType.changeChartType('column')
    chart.dimensions.add('region', (node) => node.setAlias('Region'))
    chart.measures.add('sales', (node) => node.setAlias('Sales'))

    const seed = await chart.buildVSeed()
    expect(seed.chartType).toBe('column')
    expect(seed).not.toHaveProperty('profile')
    expect(query).toHaveBeenCalledTimes(1)
  })

  it('skips profile when select is empty or custom query adapter is provided', async () => {
    const { vbi, query } = await setup()
    const emptyChart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    cleanup.push(() => emptyChart.doc.destroy())
    const emptySeed = await emptyChart.buildVSeed()
    expect(emptySeed).not.toHaveProperty('profile')
    expect(query).toHaveBeenCalledTimes(1)

    const customQuery = rs.fn(async () => ({ dataset: [{ region: 'East', sales: 10 }] }))
    const customChart = vbi.chart.create(vbi.chart.createEmpty(connectorId), { adapters: { query: customQuery } })
    cleanup.push(() => customChart.doc.destroy())
    customChart.dimensions.add('region', (node) => node.setAlias('Region'))
    customChart.measures.add('sales', (node) => node.setAlias('Sales'))
    const customSeed = await customChart.buildVSeed()
    expect(customSeed).not.toHaveProperty('profile')
    expect(customQuery).toHaveBeenCalledTimes(1)
  })

  it('propagates abort signal when cancelled during table profile query', async () => {
    const vbi = createVBI()
    const controller = new AbortController()
    const reason = new Error('profile aborted')
    let call = 0
    vbi.connectors.register(connectorId, {
      discoverSchema: async () => schema,
      query: async () => {
        call += 1
        if (call === 1) {
          return { dataset: [{ region: 'East', sales: 10 }] }
        }
        controller.abort(reason)
        throw reason
      },
    })
    cleanup.push(() => {
      vbi.connectors.unregister(connectorId)
    })
    const chart = vbi.chart.create(vbi.chart.createEmpty(connectorId))
    cleanup.push(() => chart.doc.destroy())
    chart.dimensions.add('region', (node) => node.setAlias('Region'))
    chart.measures.add('sales', (node) => node.setAlias('Sales'))

    await expect(chart.buildVSeed({ signal: controller.signal })).rejects.toBe(reason)
  })
})
