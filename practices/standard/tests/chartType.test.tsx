import { expect, test } from '@rstest/core'
import { createEmptyChart, createVBI } from '@visactor/vbi'
import { Builder as VSeedBuilder, registerAll } from '@visactor/vseed'
import { getChartTypeMeta } from 'src/components/Toolbar/config'
import { DEMO_SUPPORTED_LOCALES } from 'src/constants/builder'
import { createTranslator } from 'src/i18n'

registerAll()

const createBuilder = () => createVBI().chart.create(createEmptyChart('standard-test'))
const t = (key: string) => key

test('standard chart gallery has hierarchy sankey metadata', () => {
  const builder = createBuilder()
  const meta = getChartTypeMeta('hierarchySankey', t)

  expect(builder.chartType.getAvailableChartTypes()).toContain('hierarchySankey')
  expect(meta).toMatchObject({
    group: 'hierarchy',
    labelKey: 'toolbarChartTypeItemsHierarchySankeyLabel',
    type: 'hierarchySankey',
  })
})

test('standard chart gallery has sankey metadata', () => {
  const builder = createBuilder()
  const meta = getChartTypeMeta('sankey', t)

  expect(builder.chartType.getAvailableChartTypes()).toContain('sankey')
  expect(meta).toMatchObject({
    group: 'hierarchy',
    labelKey: 'toolbarChartTypeItemsSankeyLabel',
    type: 'sankey',
  })
})

test('standard chart gallery has waterfall and gauge metadata and translations across all locales', () => {
  const builder = createBuilder()
  const available = builder.chartType.getAvailableChartTypes()

  expect(available).toContain('waterfall')
  expect(available).toContain('gauge')

  expect(getChartTypeMeta('waterfall', t)).toMatchObject({
    group: 'comparison',
    labelKey: 'toolbarChartTypeItemsWaterfallLabel',
    type: 'waterfall',
  })
  expect(getChartTypeMeta('gauge', t)).toMatchObject({
    group: 'proportion',
    labelKey: 'toolbarChartTypeItemsGaugeLabel',
    type: 'gauge',
  })

  for (const locale of DEMO_SUPPORTED_LOCALES) {
    const tr = createTranslator(locale)
    const waterfallMeta = getChartTypeMeta('waterfall', tr)
    const gaugeMeta = getChartTypeMeta('gauge', tr)
    expect(waterfallMeta.label).not.toBe('toolbarChartTypeItemsWaterfallLabel')
    expect(waterfallMeta.description).not.toBe('toolbarChartTypeItemsWaterfallDescription')
    expect(gaugeMeta.label).not.toBe('toolbarChartTypeItemsGaugeLabel')
    expect(gaugeMeta.description).not.toBe('toolbarChartTypeItemsGaugeDescription')
  }
})

test('standard builder switches to waterfall and gauge and builds valid VSeed specs', () => {
  const builder = createBuilder()
  builder.dimensions.add('region', (d) => d.setAlias('区域'))
  builder.measures.add('sales', (m) => m.setAlias('销售额'))

  builder.chartType.changeChartType('waterfall')
  expect(builder.chartType.getChartType()).toBe('waterfall')
  expect(builder.dimensions.toJSON()[0].encoding).toBe('xAxis')
  expect(builder.measures.toJSON()[0].encoding).toBe('yAxis')
  const waterfallSpec = VSeedBuilder.from({
    chartType: 'waterfall',
    dataset: [
      { region: '华东', sales: 120 },
      { region: '华南', sales: -30 },
    ],
    dimensions: [{ id: 'region', alias: '区域', encoding: 'xAxis' }],
    measures: [{ id: 'sales', alias: '销售额', encoding: 'yAxis' }],
  }).build() as any
  expect(waterfallSpec.type).toBe('waterfall')

  builder.chartType.changeChartType('gauge')
  expect(builder.chartType.getChartType()).toBe('gauge')
  expect(builder.dimensions.toJSON()[0].encoding).toBe('color')
  expect(builder.measures.toJSON()[0].encoding).toBe('value')
  const gaugeSpec = VSeedBuilder.from({
    chartType: 'gauge',
    dataset: [{ region: '华东', sales: 76 }],
    dimensions: [{ id: 'region', alias: '区域', encoding: 'color' }],
    measures: [{ id: 'sales', alias: '销售额', encoding: 'value' }],
  }).build() as any
  expect(gaugeSpec.type).toBe('gauge')
  expect(gaugeSpec.startAngle).toBe(-180)
  expect(gaugeSpec.endAngle).toBe(0)
})
