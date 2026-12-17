import { createVBI, VBIChartBuilder } from '@visactor/vbi'
import { VQuery } from '@visactor/vquery'
import { createSupermarketDemoConfig, loadSupermarketDataset, type LoadedDataset } from '@visactor/vbi-component'
import * as Y from 'yjs'

const CONNECTOR_ID = 'website-supermarket-demo'

function createSharedVbi() {
  return createVBI()
}

type SharedVbi = ReturnType<typeof createSharedVbi>

interface SharedSupermarketRuntime {
  dataset: LoadedDataset
  vbi: SharedVbi
}

let runtimePromise: Promise<SharedSupermarketRuntime> | null = null

export function getSupermarketVbiRuntime(): Promise<SharedSupermarketRuntime> {
  if (!runtimePromise) {
    const next = loadSupermarketDataset()
      .then(async (dataset) => {
        const vquery = new VQuery()
        const columns = dataset.fields.map(({ id, type }) => ({ name: id, type }))
        await vquery.createDataset(CONNECTOR_ID, columns)
        const vqDataset = await vquery.connectDataset(CONNECTOR_ID, columns, {
          type: 'rows',
          rawDataset: dataset.rows,
        })
        const vbi = createSharedVbi()
        vbi.connectors.register(CONNECTOR_ID, async () => ({
          discoverSchema: async () => columns,
          query: async ({ queryDSL, signal }) => {
            const result = await vqDataset.query(queryDSL, { signal })
            return { dataset: result.dataset }
          },
        }))
        return { dataset, vbi }
      })
      .catch((error) => {
        runtimePromise = null
        throw error
      })
    runtimePromise = next
    return next
  }
  return runtimePromise
}

export async function createSupermarketChartBuilder(): Promise<{
  builder: VBIChartBuilder
  dataset: LoadedDataset
}> {
  const { dataset, vbi } = await getSupermarketVbiRuntime()
  const demo = createSupermarketDemoConfig(dataset.fields)
  const builder = vbi.chart.create({
    ...vbi.chart.createEmpty(CONNECTOR_ID),
    ...structuredClone(demo),
  })
  return { builder, dataset }
}

export async function createCollabSupermarketBuilders(): Promise<{
  builderA: VBIChartBuilder
  builderB: VBIChartBuilder
  dataset: LoadedDataset
}> {
  const { dataset, vbi } = await getSupermarketVbiRuntime()
  const demo = createSupermarketDemoConfig(dataset.fields)
  const builderA = vbi.chart.create({
    ...vbi.chart.createEmpty(CONNECTOR_ID),
    ...structuredClone(demo),
  })
  const replicaDoc = new Y.Doc()
  Y.applyUpdate(replicaDoc, builderA.encodeStateAsUpdate(), 'collab-init')
  const builderB = new VBIChartBuilder(replicaDoc, {
    adapters: builderA.adapters,
  })
  return { builderA, builderB, dataset }
}
