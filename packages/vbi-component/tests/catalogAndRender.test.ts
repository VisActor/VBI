import { describe, expect, test } from '@rstest/core'
import { Builder } from '@visactor/vseed'

import { chartFamilies, chartFamilyNames, getChartFamily } from '../src/render/catalog'
import { prepareChart } from '../src/render/registrations'
import { buildRenderSpec } from '../src/render/spec'
import { resolveShadcnChartTheme } from '../src/theme/shadcnThemes'

describe('chart catalog and VSeed spec rendering', () => {
  test('includes waterfall, gauge, gaugeSegment, and excludes dynamic, boxPlot, and histogram charts', () => {
    const allCharts = chartFamilyNames.flatMap((family) => [...chartFamilies[family]])
    expect(allCharts).toHaveLength(28)
    expect(chartFamilyNames).not.toContain('dynamic')
    expect(allCharts).toContain('waterfall')
    expect(allCharts).toContain('gauge')
    expect(allCharts).toContain('gaugeSegment')
    for (const removed of [
      'boxPlot',
      'histogram',
      'raceBar',
      'raceColumn',
      'raceLine',
      'raceScatter',
      'racePie',
      'raceDonut',
    ] as const) {
      expect(allCharts).not.toContain(removed)
      expect(getChartFamily(removed)).toBeUndefined()
      expect(() => prepareChart(removed, 'light')).toThrow(`Unsupported chart type: ${removed}`)
    }
    expect(getChartFamily('waterfall')).toBe('comparison')
    expect(getChartFamily('gauge')).toBe('proportion')
    expect(getChartFamily('gaugeSegment')).toBe('proportion')
    expect(getChartFamily('unknownChart')).toBeUndefined()
  })

  test('builds VSeed specs for waterfall, gauge, gaugeSegment, column, and table across locales and shadcn themes', async () => {
    const dataset = [
      { category: 'A', sales: 120, target: 200 },
      { category: 'B', sales: 80, target: 200 },
    ]

    const waterfall = await buildRenderSpec(
      {
        chartType: 'waterfall',
        dataset,
        dimensions: [{ id: 'category', alias: 'Category' }],
        measures: [{ id: 'sales', alias: 'Sales' }],
      },
      'light',
      'zh-CN',
    )
    expect(waterfall.kind).toBe('chart')
    expect(waterfall.spec).toBeTruthy()

    const gaugeTheme = resolveShadcnChartTheme('dark', 'violet', true)
    expect(gaugeTheme).toBe('shadcn-violet-dark')
    expect(Builder.getTheme(gaugeTheme)).toBeTruthy()

    const gauge = await buildRenderSpec(
      {
        chartType: 'gauge',
        dataset: [{ sales: 75, max: 100 }],
        measures: [
          { id: 'sales', alias: 'Sales', encoding: 'value' },
          { id: 'max', alias: 'Target', encoding: 'max' },
        ],
      },
      'dark',
      'ja-JP',
      true,
      undefined,
      gaugeTheme,
    )
    expect(gauge.kind).toBe('chart')
    expect(gauge.spec).toBeTruthy()

    const gaugeSegment = await buildRenderSpec(
      {
        chartType: 'gaugeSegment',
        dataset: [{ sales: 68 }],
        measures: [{ id: 'sales', alias: 'Sales', encoding: 'value' }],
      },
      'light',
      'de-DE',
    )
    expect(gaugeSegment.kind).toBe('chart')
    expect(gaugeSegment.spec).toBeTruthy()

    const table = await buildRenderSpec(
      {
        chartType: 'table',
        dataset,
        dimensions: [{ id: 'category', alias: 'Category' }],
        measures: [{ id: 'sales', alias: 'Sales' }],
      },
      'light',
      'en-US',
    )
    expect(table.kind).toBe('list')
  })
})
