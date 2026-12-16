import VChart, { type ISpec } from '@visactor/vchart'

import type { RenderSpec } from './spec'

type ChartSpec = ISpec & { animation?: boolean }

export function createChart(container: HTMLElement, spec: RenderSpec) {
  let current = spec as ChartSpec
  const chart = new VChart(current, { dom: container })
  try {
    chart.renderSync()
  } catch (error) {
    chart.release()
    throw error
  }
  return {
    update(next: RenderSpec) {
      const nextSpec = next as ChartSpec
      const morph = nextSpec.animation !== false
      chart.updateSpecSync(
        nextSpec,
        false,
        { morph, reuse: false },
        {
          change: true,
          reMake: true,
        },
      )
      current = nextSpec
    },
    async png() {
      const snapshotSpec = {
        ...current,
        ...chart.getCurrentSize(),
        autoFit: false,
        animation: false,
      }
      const snapshot = new VChart(snapshotSpec, {
        dom: document.createElement('div'),
      })
      try {
        snapshot.renderSync()
        return await snapshot.getDataURL()
      } finally {
        snapshot.release()
      }
    },
    release: () => chart.release(),
  }
}
