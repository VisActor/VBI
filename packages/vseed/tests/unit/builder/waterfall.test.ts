import { beforeAll, describe, expect, it } from '@rstest/core'
import {
  Builder,
  ChartTypeEnum,
  isPositionMeasure,
  isRectungularCoordinate,
  isWaterfall,
  registerAll,
  registerWaterfall,
  zVSeed,
  zWaterfall,
} from '@visactor/vseed'
import type { VSeed } from '@visactor/vseed'
import {
  labelWaterfall,
  waterfallColor,
  waterfallLeaderLine,
  waterfallLinearColor,
  xBandWaterfall,
  yLinearWaterfall,
} from 'src/pipeline/spec/chart/pipes'

beforeAll(() => {
  registerAll()
})

describe('waterfall chart', () => {
  it('supports standalone registration, schema parsing, and chart-type predicates', () => {
    registerWaterfall()
    expect(Builder.getAdvancedPipeline('waterfall')).toBeDefined()
    expect(Builder.getSpecPipeline('waterfall')).toBeDefined()

    const dsl: VSeed = {
      chartType: 'waterfall',
      dataset: [{ category: 'Start', value: 100 }],
    }
    expect(isWaterfall(dsl)).toBe(true)
    expect(isRectungularCoordinate(ChartTypeEnum.Waterfall)).toBe(true)
    expect(isPositionMeasure({ id: 'value', encoding: 'yAxis' }, 'waterfall')).toBe(true)
    expect(isPositionMeasure({ id: 'value', encoding: 'color' }, 'waterfall')).toBe(false)
    expect(zWaterfall.parse(dsl).chartType).toBe('waterfall')
    expect(zVSeed.parse(dsl).chartType).toBe('waterfall')
  })

  it('builds a semantic waterfall with localized labels, total, leaderLine, and stackLabel', () => {
    const spec = Builder.from({
      chartType: 'waterfall',
      locale: 'en-US',
      dataset: [
        { category: 'Start', value: 120 },
        { category: 'Growth', value: 80 },
        { category: 'Churn', value: -35 },
      ],
      dimensions: [{ id: 'category', alias: 'Item' }],
      measures: [{ id: 'value', alias: 'Amount' }],
    }).build() as any

    expect(spec.type).toBe('waterfall')
    expect(spec.direction).toBe('vertical')
    expect(spec.seriesField).toBeUndefined()
    expect(spec.calculationMode).toBe('increase')
    expect(spec.total).toEqual({ type: 'end', text: 'Total' })
    expect(spec.color.domain).toEqual(['Increase', 'Decrease', 'Total'])
    expect(spec.color.range).toEqual(['#4EC0B3', '#ED8888', '#5766EC'])
    expect(spec.theme.series.waterfall.seriesFieldName).toEqual({
      increase: 'Increase',
      decrease: 'Decrease',
      total: 'Total',
    })
    expect(spec.leaderLine.visible).toBe(true)
    expect(spec.stackLabel.visible).toBe(true)
    expect(spec.stackLabel.offset).toBe(4)
    expect(spec.stackLabel.style.fontSize).toBe(12)
    expect(spec.stackLabel.style.stroke).toBe('#fff')
    expect(spec.stackLabel.style.lineWidth).toBe(2)
    expect(spec.stackLabel.style.fill({ start: 0, end: 120, isTotal: false })).toBe('#4EC0B3')
    expect(spec.stackLabel.style.fill({ start: 200, end: 165, isTotal: false })).toBe('#ED8888')
    expect(spec.stackLabel.style.fill({ start: 0, end: 165, isTotal: true })).toBe('#5766EC')
    expect(spec.stackLabel.overlap.priority({ isTotal: true })).toBe(1)
    expect(spec.stackLabel.overlap.priority({ isTotal: false })).toBe(0)
    expect(spec.stackLabel.formatMethod(80)).toBe('80')
    expect(spec.stackLabel.formatMethod('N/A')).toBe('N/A')
    expect(spec.stackLabel.formatMethod(undefined)).toBe('')
    expect(spec.stackLabel.formatMethod('')).toBe('')

    // Synthetic total datum produced by VChart waterfallFillTotal should never show undefined or unformatted floats
    const syntheticTotalDatum = {
      [spec.xField]: 'Total',
      [spec.yField]: 2147538.9250000003,
      __VCHART_DEFAULT_DATA_SERIES_FIELD__: 'Total',
    }
    const markContent = spec.tooltip.mark.content
    expect(markContent[0].visible(syntheticTotalDatum)).toBe(true)
    expect(markContent[0].key(syntheticTotalDatum)).toBe('Item')
    expect(markContent[0].value(syntheticTotalDatum)).toBe('Total')
    expect(markContent[1].key(syntheticTotalDatum)).toBe('Amount')
    expect(markContent[1].value(syntheticTotalDatum)).not.toContain('undefined')
    expect(markContent[1].value(syntheticTotalDatum)).not.toBe('2147538.9250000003')
    expect(spec.tooltip.dimension.title.value(syntheticTotalDatum)).toBe('Total')
    expect(spec.tooltip.dimension.content[0].key(syntheticTotalDatum)).toBe('Amount')
    expect(spec.tooltip.dimension.content[0].value(syntheticTotalDatum)).not.toBe('2147538.9250000003')
  })

  it('formats zh-CN total tooltip, respects measure numFormat, and guards enabled bar label on synthetic total', () => {
    const spec = Builder.from({
      chartType: 'waterfall',
      locale: 'zh-CN',
      dataset: [
        { province: '上海', region: '华东', profit: 121700, sales: 500000 },
        { province: '浙江', region: '华东', profit: -131700, sales: 400000 },
      ],
      dimensions: [
        { id: 'province', encoding: 'xAxis' },
        { id: 'region', encoding: 'tooltip' },
      ],
      measures: [
        { id: 'profit', encoding: 'yAxis', autoFormat: true },
        { id: 'sales', encoding: 'tooltip' },
      ],
      label: { enable: true, showDimension: true, showValue: true },
    }).build() as any

    const syntheticTotalDatum = {
      [spec.xField]: '总计',
      [spec.yField]: 2147538.9250000003,
    }
    const normalDatum = spec.data.values[0]

    // Normal datum keeps all tooltip rows intact
    expect(spec.tooltip.mark.content[0].visible(normalDatum)).toBe(true)
    expect(spec.tooltip.mark.content[0].value(normalDatum)).toBe('上海')
    expect(spec.tooltip.mark.content[1].visible(normalDatum)).toBe(true)
    expect(spec.tooltip.mark.content[1].value(normalDatum)).toBe('华东')
    expect(spec.tooltip.mark.content[2].key(normalDatum)).toBe('profit')
    expect(spec.tooltip.mark.content[3].visible(normalDatum)).toBe(true)
    expect(spec.tooltip.dimension.title.value(normalDatum)).toBe('上海')
    expect(spec.tooltip.dimension.content[0].key(normalDatum)).toBe('profit')

    // Synthetic total datum displays 总计 + formatted profit and hides missing secondary dims/measures
    expect(spec.tooltip.mark.content[0].visible(syntheticTotalDatum)).toBe(true)
    expect(spec.tooltip.mark.content[0].value(syntheticTotalDatum)).toBe('总计')
    expect(spec.tooltip.mark.content[1].visible(syntheticTotalDatum)).toBe(false)
    expect(spec.tooltip.mark.content[2].key(syntheticTotalDatum)).toBe('profit')
    expect(spec.tooltip.mark.content[2].value(syntheticTotalDatum)).toBe('214.75万')
    expect(spec.tooltip.mark.content[3].visible(syntheticTotalDatum)).toBe(false)
    expect(spec.tooltip.dimension.title.value(syntheticTotalDatum)).toBe('总计')
    expect(spec.tooltip.dimension.content[0].value(syntheticTotalDatum)).toBe('214.75万')

    // Enabled bar label also formats synthetic total datum cleanly without undefined
    expect(spec.label.visible).toBe(true)
    expect(spec.label.formatMethod('', syntheticTotalDatum)).toBe('214.75万')
    expect(spec.label.formatMethod('', { [spec.xField]: '总计' })).toBe('')
    expect(spec.label.formatMethod('', normalDatum)).toContain('上海')
    expect(spec.tooltip.mark.content[2].value({ [spec.xField]: '总计' })).toBe('')
    expect(spec.tooltip.mark.content[2].value(normalDatum)).toBe('12.17万')
    expect(spec.tooltip.dimension.content[0].value(normalDatum)).toBe('12.17万')

    // Explicit measure numFormat takes precedence over default stackLabel.autoFormat
    const percentSpec = Builder.from({
      chartType: 'waterfall',
      locale: 'en-US',
      dataset: [{ item: 'A', rate: 0.25 }],
      measures: [{ id: 'rate', numFormat: { type: 'percent', fractionDigits: 1 } }],
    }).build() as any
    expect(percentSpec.stackLabel.formatMethod(0.25)).toBe('25.0%')

    // yAxis.max: true on waterfall must not clamp cumulative stack to single-delta max,
    // and xAxis timeFormat preserves the synthetic total label intact
    const axisSpec = Builder.from({
      chartType: 'waterfall',
      locale: 'zh-CN',
      dataset: [
        { dt: '2024-01-15', delta: 100 },
        { dt: '2024-02-15', delta: 120 },
      ],
      dimensions: [{ id: 'dt', timeFormat: { type: 'month' } }],
      measures: [{ id: 'delta' }],
      yAxis: { nice: false, max: true },
    }).build() as any
    const yAxis = axisSpec.axes.find((a: any) => a.orient === 'left')
    const xAxis = axisSpec.axes.find((a: any) => a.orient === 'bottom')
    expect(yAxis.nice).toBe(false)
    expect(yAxis.max).toBeUndefined()
    expect(xAxis.label.formatMethod('总计')).toBe('总计')
    expect(xAxis.label.formatMethod('2024-01-15')).toBe('2024-1')
  })

  it('supports total disabled, field-driven totals, decrease mode, custom colorMapping, and stackLabel formats', () => {
    const noTotalSpec = Builder.from({
      chartType: 'waterfall',
      locale: 'zh-CN',
      dataset: [
        { category: 'A', value: 50 },
        { category: 'B', value: -20 },
      ],
      total: { enable: false },
      calculationMode: 'decrease',
      leaderLine: { enable: false, lineColor: '#999', lineWidth: 2, lineDash: [2, 2] },
      color: {
        positiveColor: '#00AA66',
        negativeColor: '#DD3344',
        colorMapping: { increase: '#11BB77' },
      },
      stackLabel: {
        enable: true,
        position: 'absolute' as any,
        valueType: 'absolute',
        offset: 12,
        labelColor: '#111111',
        labelFontSize: 14,
        labelFontWeight: 600,
        numFormat: { type: 'number', fractionDigits: 1 },
      },
    }).build() as any

    expect(noTotalSpec.calculationMode).toBe('decrease')
    expect(noTotalSpec.total).toEqual({ type: 'field', tagField: '__vseed_waterfall_no_total__' })
    expect(noTotalSpec.color.domain).toEqual(['增加', '减少'])
    expect(noTotalSpec.color.range).toEqual(['#00AA66', '#DD3344'])
    expect(noTotalSpec.color.specified?.['增加']).toBe('#11BB77')
    expect(noTotalSpec.leaderLine).toEqual({
      visible: false,
      style: { stroke: '#999', lineWidth: 2, lineDash: [2, 2] },
    })
    expect(noTotalSpec.stackLabel.formatMethod(12.34)).toBe('12.3')

    const fieldTotalSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { category: 'Q1', value: 40, isTotal: false, start: 0, count: 1 },
        { category: 'Subtotal', value: 40, isTotal: true, start: 0, count: 1 },
      ],
      dimensions: [{ id: 'category', alias: 'Category' }],
      measures: [{ id: 'value', alias: 'Value' }],
      total: {
        tagField: 'isTotal',
        valueField: 'value',
        startField: 'start',
        collectCountField: 'count',
        text: 'Subtotal',
        totalColor: '#334455',
      },
      stackLabel: {
        enable: true,
        autoFormat: false,
      },
    }).build() as any

    expect(fieldTotalSpec.total).toEqual({
      type: 'field',
      tagField: 'isTotal',
      valueField: 'value',
      startField: 'start',
      collectCountField: 'count',
      text: 'Subtotal',
    })
    expect(fieldTotalSpec.color.range[2]).toBe('#334455')
    expect(fieldTotalSpec.stackLabel.formatMethod(40)).toBe('40')
  })

  it('supports grouped stacked waterfall, linear color, dark theme, pivot waterfall, and dynamicFilter prepare', async () => {
    const stackedBuilder = Builder.from({
      chartType: 'waterfall',
      theme: 'dark',
      dataset: [
        { quarter: 'Q1', channel: 'Online', value: 80 },
        { quarter: 'Q1', channel: 'Offline', value: 40 },
        { quarter: 'Q2', channel: 'Online', value: -30 },
      ],
      dimensions: [
        { id: 'quarter', encoding: 'xAxis' },
        { id: 'channel', encoding: 'color' },
      ],
      measures: [{ id: 'value' }],
    })
    const stackedAdvanced = stackedBuilder.buildAdvanced()!
    const colorMapSnapshot = { ...stackedAdvanced.datasetReshapeInfo[0].unfoldInfo.colorIdMap }
    const stackedSpec = stackedBuilder.buildSpec(stackedAdvanced) as any

    expect(stackedSpec.seriesField).toBeDefined()
    expect(stackedSpec.color.type).toBe('ordinal')
    expect(stackedSpec.color.specified['总计']).toBe('#2E62F1')
    expect(stackedSpec.theme.series.waterfall.seriesFieldName.total).toBe('总计')
    expect(stackedAdvanced.datasetReshapeInfo[0].unfoldInfo.colorIdMap).toEqual(colorMapSnapshot)

    const linearColorSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { quarter: 'Q1', value: 80, heat: 0.2 },
        { quarter: 'Q2', value: -30, heat: 0.9 },
      ],
      dimensions: [{ id: 'quarter', encoding: 'xAxis' }],
      measures: [
        { id: 'value', encoding: 'yAxis' },
        { id: 'heat', encoding: 'color' },
      ],
    }).build() as any

    expect(linearColorSpec.color.type).toBe('linear')
    expect(linearColorSpec.theme.series.waterfall.seriesFieldName.total).toBe('总计')

    const pivotLinearColorSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { region: 'East', quarter: 'Q1', value: 80, heat: 10 },
        { region: 'West', quarter: 'Q1', value: 40, heat: 90 },
      ],
      dimensions: [
        { id: 'quarter', encoding: 'xAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [
        { id: 'value', encoding: 'yAxis' },
        { id: 'heat', encoding: 'color' },
      ],
    }).build() as any
    expect(pivotLinearColorSpec.indicators[0].chartSpec.color.type).toBe('linear')
    expect(pivotLinearColorSpec.indicators[0].chartSpec.color.domain).toEqual([10, 90])
    expect(pivotLinearColorSpec.legends.type).toBe('color')

    const pivotSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { region: 'East', item: 'Start', value: 100 },
        { region: 'East', item: 'Delta', value: -20 },
        { region: 'West', item: 'Start', value: 80 },
        { region: 'West', item: 'Delta', value: 30 },
      ],
      dimensions: [
        { id: 'item', encoding: 'xAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'value' }],
      legend: { border: true },
    }).build() as any

    expect(pivotSpec.indicators).toBeDefined()
    expect(pivotSpec.indicators[0].chartSpec.type).toBe('waterfall')
    expect(pivotSpec.legends.data.map((item: any) => item.label)).toEqual(['增加', '减少', '总计'])
    expect(pivotSpec.legends.data[0].shape.outerBorder).toBeDefined()
    expect(pivotSpec.legends.item.label.formatMethod('总计')).toBe('总计')

    const pivotGroupedSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { region: 'East', item: 'Start', channel: 'A', value: 100 },
        { region: 'East', item: 'Start', channel: 'B', value: 50 },
        { region: 'West', item: 'Start', channel: 'A', value: 80 },
      ],
      dimensions: [
        { id: 'item', encoding: 'xAxis' },
        { id: 'channel', encoding: 'color' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'value' }],
    }).build() as any
    expect(pivotGroupedSpec.legends.data.map((item: any) => item.label)).toEqual(['A', 'B'])

    const pivotNoLegendSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { region: 'East', item: 'Start', value: 100 },
        { region: 'West', item: 'Start', value: 80 },
      ],
      dimensions: [
        { id: 'item', encoding: 'xAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'value' }],
      legend: { enable: false },
    }).build() as any
    expect(pivotNoLegendSpec.legends).toEqual([])

    const tooltipExtraSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { item: 'Start', value: 100, note: 12 },
        { item: 'Delta', value: -20, note: 5 },
      ],
      dimensions: [{ id: 'item', encoding: 'xAxis' }],
      measures: [
        { id: 'value', alias: 'Value', encoding: 'yAxis' },
        { id: 'note', alias: 'Note', encoding: 'tooltip' },
      ],
    }).build() as any
    const markContent = tooltipExtraSpec.tooltip.mark.content
    const normalDatum = tooltipExtraSpec.data.values[0]
    expect(markContent[0].value(undefined)).toBe('')
    expect(markContent[1].key(undefined)).toBe('')
    expect(markContent[1].value(undefined)).toBe('')
    expect(markContent[1].value(normalDatum)).toBe('100')
    expect(markContent[2].visible(normalDatum)).toBe(true)
    expect(markContent[2].key(normalDatum)).toBe('Note')
    expect(markContent[2].value(normalDatum)).toBe('12')
    expect(markContent[2].value(undefined)).toBe('')
    expect(tooltipExtraSpec.tooltip.dimension.title.value(undefined)).toBe('')
    expect(tooltipExtraSpec.tooltip.dimension.title.value(normalDatum)).toBe('Start')
    expect(tooltipExtraSpec.tooltip.dimension.content[0].key(undefined)).toBe('')
    expect(tooltipExtraSpec.tooltip.dimension.content[0].value(undefined)).toBe('')
    expect(tooltipExtraSpec.tooltip.dimension.content[0].key(normalDatum)).toBe('Value')
    expect(tooltipExtraSpec.tooltip.dimension.content[0].value(normalDatum)).toBe('100')

    const pivotNoTotalSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { region: 'East', item: 'Start', value: 100 },
        { region: 'West', item: 'Start', value: 80 },
      ],
      dimensions: [
        { id: 'item', encoding: 'xAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'value' }],
      total: { enable: false },
      color: { colorMapping: { increase: '#11AA55' } },
    }).build() as any
    expect(pivotNoTotalSpec.legends.data.map((item: any) => item.label)).toEqual(['增加', '减少'])
    expect(pivotNoTotalSpec.legends.data[0].shape.fill).toBe('#11AA55')

    const multiMeasureTooltipSpec = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { item: 'Start', value: 100 },
        { item: 'Delta', value: -20 },
      ],
      dimensions: [{ id: 'item', encoding: 'xAxis' }],
      measures: [{ id: 'value', alias: 'Value', encoding: 'yAxis' }],
    }).build() as any
    const simpleDatum = multiMeasureTooltipSpec.data.values[0]
    expect(multiMeasureTooltipSpec.tooltip.dimension.content[0].key(simpleDatum)).toBe('Value')
    expect(multiMeasureTooltipSpec.tooltip.dimension.content[0].value(simpleDatum)).toBe('100')
    expect(multiMeasureTooltipSpec.tooltip.dimension.content[0].value({})).toBe('')
    expect(multiMeasureTooltipSpec.tooltip.mark.content[1].value({})).toBe('')

    const existingAxisBuilder = Builder.from({
      chartType: 'waterfall',
      dataset: [{ item: 'Start', value: 100 }],
      dimensions: [{ id: 'item', encoding: 'xAxis' }],
      measures: [{ id: 'value', encoding: 'yAxis' }],
      yAxis: { max: true },
    })
    const existingAxisAdvanced = existingAxisBuilder.buildAdvanced()!
    const existingAxisCtx = { advancedVSeed: existingAxisAdvanced, vseed: existingAxisBuilder.vseed } as any
    const xResult = xBandWaterfall({ axes: [{ orient: 'top' }] } as any, existingAxisCtx) as any
    expect(xResult.axes[0]).toEqual({ orient: 'top' })
    const yResult = yLinearWaterfall({ axes: [{ orient: 'right', max: 99 }] } as any, existingAxisCtx) as any
    expect(yResult.axes[0]).toEqual({ orient: 'right', max: 99 })
    expect(yResult.axes[1].max).toBeUndefined()

    const preparedBuilder = Builder.from({
      chartType: 'waterfall',
      dataset: [
        { item: 'A', value: 10 },
        { item: 'B', value: 20 },
      ],
      barStyle: { barColor: '#123456' },
    })
    await preparedBuilder.prepare()
    expect(preparedBuilder.build()).toBeDefined()
  })

  it('handles missing optional config branches safely in waterfall pipes', () => {
    const emptyAdvanced = {
      chartType: 'waterfall',
      config: {},
      datasetReshapeInfo: [{ foldInfo: { foldMap: {} }, unfoldInfo: { colorItems: [] } }],
      measures: [],
    } as any
    const ctx = { advancedVSeed: emptyAdvanced, vseed: { chartType: 'waterfall', dataset: [] } } as any

    expect(waterfallColor({}, ctx)).toEqual({})
    expect(waterfallLinearColor({}, ctx)).toEqual({})
    expect(waterfallLeaderLine({}, ctx)).toEqual({})
    expect(labelWaterfall({}, ctx)).toEqual({})
  })

  it('keeps shared xBand, yLinear, and tooltip behavior intact for column charts', () => {
    const columnSpec = Builder.from({
      chartType: 'column',
      locale: 'zh-CN',
      dataset: [
        { date: '2024-01-15', sales: 120, extra: 15 },
        { date: '2024-02-15', sales: 240, extra: 30 },
      ],
      dimensions: [{ id: 'date', alias: 'Date', encoding: 'xAxis', timeFormat: { type: 'month' } }],
      measures: [
        { id: 'sales', alias: 'Sales', encoding: 'yAxis' },
        { id: 'extra', alias: 'Extra', encoding: 'tooltip' },
      ],
      yAxis: { max: true },
    }).build() as any

    const xAxis = columnSpec.axes.find((a: any) => a.orient === 'bottom')
    const yAxis = columnSpec.axes.find((a: any) => a.orient === 'left')
    expect(xAxis.label.formatMethod('2024-01-15')).toBe('2024-1')
    expect(yAxis.max).toBe(240)

    const datum = columnSpec.data.values[0]
    expect(columnSpec.tooltip.mark.content[0].key(datum)).toBe('Date')
    expect(columnSpec.tooltip.mark.content[0].value(datum)).toBe('2024-1')
    expect(columnSpec.tooltip.mark.content[1].key(datum)).toBe('Sales')
    expect(columnSpec.tooltip.mark.content[1].value(datum)).toBe('120')
    expect(columnSpec.tooltip.mark.content[2].visible(datum)).toBe(true)
    expect(columnSpec.tooltip.mark.content[2].value(datum)).toBe('15')
    expect(columnSpec.tooltip.dimension.title.value(datum)).toBe('2024-1')
    expect(columnSpec.tooltip.dimension.content[0].key(datum)).toBe('Sales')
    expect(columnSpec.tooltip.dimension.content[0].value(datum)).toBe('120')
  })
})
