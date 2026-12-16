import { ColorIdEncoding } from '@visactor/vseed'
import {
  ListTable,
  PivotChart,
  type ListTableConstructorOptions,
  type PivotChartConstructorOptions,
  PivotTable,
  type PivotTableConstructorOptions,
  register,
} from '@visactor/vtable'

import type { RendererKind, RenderSpec } from './spec'

function enableLegendFiltering(table: PivotChart) {
  table.on('legend_item_click', ({ value }) => {
    table.updateFilterRules([
      {
        filterKey: ColorIdEncoding,
        filteredValues: Array.isArray(value) ? value : [value],
      },
    ])
  })
  table.on('legend_change', ({ value }) => {
    if (!Array.isArray(value) || value.length !== 2) {
      return
    }
    const [min, max] = value.map(Number)
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return
    }
    table.updateFilterRules([
      {
        filterFunc: (record: Record<string, unknown>) => {
          const key = record[ColorIdEncoding]
          const n = typeof key === 'string' ? record[key] : undefined
          return typeof n === 'number' && n >= min && n <= max
        },
      },
    ])
  })
}

async function initializedSurface(
  table: ListTable | PivotTable | PivotChart,
  update: (spec: RenderSpec) => Promise<unknown>,
) {
  await new Promise<void>((resolve) => {
    const id = table.on('initialized', () => {
      table.off(id)
      resolve()
    })
  })
  return {
    update,
    png: () => table.exportImg(),
    release: () => table.release(),
  }
}

function hasVChartColumn(columns: unknown): boolean {
  if (!Array.isArray(columns)) {
    return false
  }
  return columns.some((column) => {
    if (!column || typeof column !== 'object') {
      return false
    }
    const candidate = column as { chartModule?: unknown; columns?: unknown }
    return candidate.chartModule === 'vchart' || hasVChartColumn(candidate.columns)
  })
}

async function ensureVChartModule(spec: RenderSpec) {
  if (!hasVChartColumn((spec as ListTableConstructorOptions).columns)) {
    return
  }
  const { default: VChart } = await import('@visactor/vchart')
  register.chartModule('vchart', VChart)
}

export async function createTable(container: HTMLElement, kind: Exclude<RendererKind, 'chart'>, spec: RenderSpec) {
  if (kind === 'list') {
    await ensureVChartModule(spec)
    const table = new ListTable(container, spec as ListTableConstructorOptions)
    return initializedSurface(table, async (next) => {
      await ensureVChartModule(next)
      return table.updateOption(next as ListTableConstructorOptions)
    })
  }
  if (kind === 'pivotTable') {
    const table = new PivotTable(container, spec as PivotTableConstructorOptions)
    return initializedSurface(table, (next) => table.updateOption(next as PivotTableConstructorOptions))
  }
  const { default: VChart } = await import('@visactor/vchart')
  register.chartModule('vchart', VChart)
  const table = new PivotChart(container, spec as PivotChartConstructorOptions)
  enableLegendFiltering(table)
  return initializedSurface(table, (next) => table.updateOption(next as PivotChartConstructorOptions))
}
