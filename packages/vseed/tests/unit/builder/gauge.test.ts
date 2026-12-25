import { beforeAll, describe, expect, it } from '@rstest/core'
import {
  Builder,
  isGauge,
  isGaugeSegment,
  isPositionMeasure,
  registerAll,
  registerCustomTheme,
  registerGauge,
  registerGaugeSegment,
  zGauge,
  zGaugeSegment,
  zVSeed,
} from '@visactor/vseed'
import type { VSeed } from '@visactor/vseed'
import { attachGaugeSegmentFields, attachPivotGaugeSegmentFields } from 'src/pipeline/advanced/chart/pipes'
import {
  datasetGauge,
  gaugeDiscreteLegend,
  gaugeIndicator,
  gaugePointer,
  gaugeSegmentPointer,
  pivotGaugeIndicator,
} from 'src/pipeline/spec/chart/pipes'
import { GAUGE_SERIES_ID } from 'src/pipeline/spec/chart/pipes/init/gauge'
import {
  estimateTextWidth,
  getGaugeGeometry,
  getRadialTextAlign,
  getRadialTextBaseline,
} from 'src/pipeline/spec/chart/pipes/markStyle/gaugeGeometryUtils'

beforeAll(() => {
  registerAll()
})

const mockCtx = {
  getCenter: () => ({ x: 200, y: 200 }),
  getLayoutRadius: () => 180,
}

const smallCtx = {
  getCenter: () => ({ x: 100, y: 100 }),
  getLayoutRadius: () => 80,
}

describe('gauge chart', () => {
  it('supports standalone registration, schema parsing, geometry helpers, and predicates', () => {
    registerGauge()
    registerGaugeSegment()
    expect(Builder.getAdvancedPipeline('gauge')).toBeDefined()
    expect(Builder.getSpecPipeline('gauge')).toBeDefined()
    expect(Builder.getAdvancedPipeline('gaugeSegment')).toBeDefined()
    expect(Builder.getSpecPipeline('gaugeSegment')).toBeDefined()

    const dsl: VSeed = {
      chartType: 'gauge',
      dataset: [{ metric: 'SLA', value: 78 }],
    }
    const segDsl: VSeed = {
      chartType: 'gaugeSegment',
      dataset: [{ metric: 'Health', value: 84 }],
    }
    expect(isGauge(dsl)).toBe(true)
    expect(isGaugeSegment(segDsl)).toBe(true)
    expect(isPositionMeasure({ id: 'value', encoding: 'value' }, 'gauge')).toBe(true)
    expect(isPositionMeasure({ id: 'value', encoding: 'value' }, 'gaugeSegment')).toBe(true)
    expect(isPositionMeasure({ id: 'value', encoding: 'max' }, 'gauge')).toBe(false)
    expect(zGauge.parse(dsl).chartType).toBe('gauge')
    expect(zGaugeSegment.parse(segDsl).chartType).toBe('gaugeSegment')
    expect(zVSeed.parse(dsl).chartType).toBe('gauge')
    expect(zVSeed.parse(segDsl).chartType).toBe('gaugeSegment')

    expect(getGaugeGeometry({})).toEqual({
      outerRadius: 0.8,
      innerRadius: 0.6,
      startAngle: -180,
      endAngle: 0,
    })
    expect(getRadialTextAlign(0)).toBe('center')
    expect(getRadialTextAlign(1)).toBe('start')
    expect(getRadialTextAlign(-1)).toBe('end')
    expect(getRadialTextBaseline(1, 0)).toBe('middle')
    expect(getRadialTextBaseline(0.2, 0.9)).toBe('top')
    expect(getRadialTextBaseline(0.2, -0.9)).toBe('bottom')
    expect(getRadialTextBaseline(0.9, 0.2)).toBe('middle')
    expect(estimateTextWidth('12.17万', 10)).toBeGreaterThan(estimateTextWidth('76', 10))
  })

  it('builds a semi-circle progress gauge with native CircularProgress, native Indicator, inner track, dotted ticks, pointer, and tooltip', () => {
    const spec = Builder.from({
      chartType: 'gauge',
      locale: 'en-US',
      dataset: [{ metric: 'SLA', value: 78, note: 'Good', target: 90 }],
      dimensions: [
        { id: 'metric', alias: 'Metric', encoding: 'color' },
        { id: 'note', alias: 'Note', encoding: 'tooltip' },
      ],
      measures: [
        { id: 'value', alias: 'Score', encoding: 'value' },
        { id: 'target', alias: 'Target', encoding: 'tooltip' },
      ],
    }).build() as any

    expect(spec.type).toBe('gauge')
    expect(spec.outerRadius).toBe(0.8)
    expect(spec.innerRadius).toBe(0.6)
    expect(spec.startAngle).toBe(-180)
    expect(spec.endAngle).toBe(0)
    expect(spec.centerY).toBe('72%')
    expect(spec.layoutRadius).toBe('auto')

    // Native CircularProgressSeries with clamp (no manual endAngle override)
    expect(spec.gauge.id).toBe(GAUGE_SERIES_ID)
    expect(spec.gauge.type).toBe('circularProgress')
    expect(spec.gauge.stack).toBe(false)
    expect(spec.gauge.clamp).toBe(true)
    expect(spec.gauge.track.visible).toBe(true)

    expect(spec.pointer.visible).toBe(false)
    expect(spec.pin.visible).toBe(false)
    expect(spec.axes[0].orient).toBe('angle')
    expect(spec.axes[0].visible).toBe(false)
    expect(spec.axes[0].min).toBe(0)
    expect(spec.axes[0].max).toBe(100)
    expect(spec.axes[1]).toEqual({ orient: 'radius', visible: false })

    // Lightweight extensionMarks for inner track, dot ticks/labels, and triangle pointer
    const extMarks = spec.extensionMark as any[]
    expect(Array.isArray(extMarks)).toBe(true)

    const innerTrack = extMarks.find((m) => m.type === 'arc')
    expect(innerTrack).toBeDefined()
    expect(innerTrack.style.outerRadius({}, mockCtx)).toBe(108)
    expect(innerTrack.style.outerRadius({}, undefined)).toBe(0)
    expect(innerTrack.style.innerRadius({}, mockCtx)).toBe(90)
    expect(innerTrack.style.innerRadius({}, undefined)).toBe(0)
    expect(innerTrack.style.x({}, mockCtx)).toBe(200)
    expect(innerTrack.style.x({}, undefined)).toBe(0)
    expect(innerTrack.style.y({}, mockCtx)).toBe(200)
    expect(innerTrack.style.y({}, undefined)).toBe(0)

    const symbolMarks = extMarks.filter((m) => m.type === 'symbol')
    expect(symbolMarks.filter((m) => m.style.size === 5)).toHaveLength(5)
    expect(symbolMarks.filter((m) => m.style.size === 3)).toHaveLength(16)
    expect(symbolMarks[0].style.x({}, mockCtx)).toBeTypeOf('number')
    expect(symbolMarks[0].style.y({}, mockCtx)).toBeTypeOf('number')
    expect(symbolMarks[0].style.x({}, undefined)).toBe(0)
    expect(symbolMarks[0].style.y({}, undefined)).toBe(0)
    const subTickMark = symbolMarks.find((m) => m.style.size === 3)
    expect(subTickMark.style.x({}, mockCtx)).toBeTypeOf('number')
    expect(subTickMark.style.y({}, mockCtx)).toBeTypeOf('number')

    const pointerMark = extMarks.find((m) => m.type === 'path')
    expect(pointerMark).toBeDefined()
    expect(pointerMark.animation).toBe(true)
    expect(pointerMark.animationAppear.channel.angle.from).toBeCloseTo(-Math.PI / 2, 5)
    expect(pointerMark.animationUpdate.channel).toEqual(['angle'])
    const datum = spec.data.values[0]
    expect(pointerMark.style.visible(datum, mockCtx)).toBe(true)
    expect(pointerMark.style.angle(datum)).toBeCloseTo(-180 + 0.78 * 180 + 90, 5)
    expect(pointerMark.style.angle({})).toBeTypeOf('number')
    expect(pointerMark.style.path(datum, mockCtx)).toContain('M 0 2 ')
    expect(pointerMark.style.path(datum, smallCtx)).toContain('M 0 ')
    expect(pointerMark.style.path(datum, undefined)).toContain('M 0 2 ')
    expect(pointerMark.style.anchor(datum, mockCtx)).toEqual([200, 200])
    expect(pointerMark.style.anchor(datum, undefined)).toEqual([0, 0])
    expect(pointerMark.style.x(datum, mockCtx)).toBe(200)
    expect(pointerMark.style.y(datum, mockCtx)).toBe(200 - 0.6 * 180)
    expect(pointerMark.style.x(datum, undefined)).toBe(0)
    expect(pointerMark.style.y(datum, undefined)).toBe(0)

    const axisLabelMarks = extMarks.filter((m) => m.type === 'text')
    expect(axisLabelMarks).toHaveLength(5)
    expect(axisLabelMarks[0].style.text).toBe('0')
    expect(axisLabelMarks[0].style.visible({}, mockCtx)).toBe(true)
    expect(axisLabelMarks[0].style.visible({}, smallCtx)).toBe(true)
    expect(axisLabelMarks[2].style.visible({}, mockCtx)).toBe(true)
    expect(axisLabelMarks[2].style.visible({}, smallCtx)).toBe(false)
    expect(axisLabelMarks[0].style.textAlign({}, mockCtx)).toBe('start')
    expect(axisLabelMarks[0].style.textAlign({}, smallCtx)).toBe('center')
    expect(axisLabelMarks[0].style.textBaseline({}, mockCtx)).toBe('middle')
    expect(axisLabelMarks[0].style.textBaseline({}, smallCtx)).toBe('top')
    expect(axisLabelMarks[0].style.fontSize({}, mockCtx)).toBe(12)
    expect(axisLabelMarks[0].style.fontSize({}, smallCtx)).toBe(9)
    expect(axisLabelMarks[0].style.fontSize({}, undefined)).toBe(12)
    expect(axisLabelMarks[0].style.x({}, mockCtx)).toBeTypeOf('number')
    expect(axisLabelMarks[0].style.y({}, mockCtx)).toBeTypeOf('number')
    expect(axisLabelMarks[0].style.x({}, smallCtx)).toBeTypeOf('number')
    expect(axisLabelMarks[0].style.y({}, smallCtx)).toBe(108)
    expect(axisLabelMarks[0].style.x({}, undefined)).toBe(0)

    // Native VChart Indicator component with hover trigger (no WeakMap / vchart.on / setAttributes)
    expect(spec.indicator.visible).toBe(true)
    expect(spec.indicator.fixed).toBe(true)
    expect(spec.indicator.trigger).toBe('hover')
    expect(spec.indicator.offsetY).toBe('44%')
    expect(spec.indicator.title.style.dy).toBe(-25)
    expect(spec.indicator.content.style.dy).toBe(-25)
    expect(spec.indicator.title.style.text()).toBe('SLA')
    expect(spec.indicator.content.style.text()).toBe('78')
    expect(spec.indicator.title.style.text(datum)).toBe('SLA')
    expect(spec.indicator.content.style.text(datum)).toBe('78')
    expect(spec.indicator.content.style.text({})).toBe('')

    expect(spec.tooltip.mark.title.value(datum)).toBe('SLA')
    expect(spec.tooltip.mark.title.value(undefined)).toBe('')
    expect(spec.tooltip.mark.content[0].key(datum)).toBe('Score')
    expect(spec.tooltip.mark.content[0].key(undefined)).toBe('')
    expect(spec.tooltip.mark.content[0].value(datum)).toBe('78')
    expect(spec.tooltip.mark.content[0].value(undefined)).toBe('')
    expect(spec.tooltip.mark.content[0].value({})).toBe('')
    expect(spec.tooltip.mark.content.some((c: any) => c.key === 'Note' && c.value(datum) === 'Good')).toBe(true)
    expect(spec.tooltip.mark.content.some((c: any) => c.key === 'Target' && c.value(datum) === '90')).toBe(true)
    expect(spec.tooltip.mark.content[1].visible(datum)).toBe(true)
    expect(spec.tooltip.mark.content[1].visible({})).toBe(false)
    expect(spec.tooltip.mark.content[1].value({})).toBe('')
  })

  it('resolves dynamic min/max encodings, percent auto-max, large values, negative values, and max<=min guard', () => {
    const encodedRangeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ name: 'Speed', current: '120', low: '20', high: '200' }],
      measures: [
        { id: 'current', encoding: 'value' },
        { id: 'low', encoding: 'min' },
        { id: 'high', encoding: 'max' },
      ],
    }).build() as any
    expect(encodedRangeSpec.axes[0].min).toBe(20)
    expect(encodedRangeSpec.axes[0].max).toBe(200)

    const percentSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 0.72 }],
      measures: [{ id: 'value', numFormat: { type: 'percent' } }],
    }).build() as any
    expect(percentSpec.axes[0].min).toBe(0)
    expect(percentSpec.axes[0].max).toBe(1)

    const largeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 450 }],
    }).build() as any
    expect(largeSpec.axes[0].max).toBeGreaterThan(450)

    const negativeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: -25 }],
    }).build() as any
    expect(negativeSpec.axes[0].min).toBe(-30)
    expect(negativeSpec.axes[0].max).toBe(100)

    const tightGaugeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 68 }, { value: 92 }],
      axis: { nice: false, zero: false },
    }).build() as any
    expect(tightGaugeSpec.axes[0].min).toBe(68)
    expect(tightGaugeSpec.axes[0].max).toBe(92)

    const niceNonZeroGaugeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 68 }, { value: 145 }],
      axis: { nice: true, zero: false },
    }).build() as any
    expect(niceNonZeroGaugeSpec.axes[0].min).toBe(60)
    expect(niceNonZeroGaugeSpec.axes[0].max).toBe(200)

    const invertedRangeSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 50 }],
      min: 100,
      max: 80,
    }).build() as any
    expect(invertedRangeSpec.axes[0].min).toBe(100)
    expect(invertedRangeSpec.axes[0].max).toBe(200)

    const emptyAdvanced = {
      chartType: 'gauge',
      dataset: [],
      datasetReshapeInfo: [
        {
          id: 'gauge',
          foldInfo: { measureValue: '__MeaValue__', measureId: '__MeaId__', foldMap: {} },
          unfoldInfo: { encodingColorId: '__Color__', colorIdMap: {} },
        },
      ],
      config: {},
      measures: [],
    } as any
    const emptyCtx = { advancedVSeed: emptyAdvanced, vseed: { chartType: 'gauge', dataset: [] } } as any
    expect((datasetGauge({}, emptyCtx) as any).data.values).toEqual([])
    expect((gaugeIndicator({}, emptyCtx) as any).indicator).toBeUndefined()
    expect((pivotGaugeIndicator({}, emptyCtx) as any).extensionMark).toBeUndefined()
  })

  it('supports gaugeSegment with native CommonChart stack, explicit threshold bands, enable toggles, and themed centerText', () => {
    const lightGaugeSegmentTheme = Builder.getTheme('light')!.config!.gaugeSegment!
    registerCustomTheme('gauge-custom-theme', {
      config: {
        gaugeSegment: {
          ...lightGaugeSegmentTheme,
          fontFamily: '"Inter", sans-serif',
          centerText: {
            ...lightGaugeSegmentTheme.centerText,
            titleColor: '#123456',
            subTitleColor: '#654321',
            titleFontSize: 26,
            titleFontWeight: 700,
            subTitleFontSize: 13,
            subTitleOpacity: 0.9,
            gap: 6,
          },
        },
      },
    })

    const segmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      theme: 'gauge-custom-theme',
      dataset: [{ metric: 'Health', score: 82 }],
      min: 0,
      max: 100,
      padAngle: 3,
      cornerRadius: 4,
      roundCap: false,
      segments: [
        { value: 100, color: '#4EC0B3', label: 'Good' },
        { value: 50, color: '#ED8888' },
      ],
      pointer: {
        enable: false,
        width: 0.2,
        height: 0.5,
        color: '#FF0000',
        stroke: '#111111',
      },
      track: { enable: false, color: '#333', opacity: 0.5 },
      axis: {
        enable: true,
        tickCount: 6,
        tick: { enable: true, tickColor: '#999', tickSize: 6 },
        subTick: { enable: true, tickCount: 2, tickSize: 3 },
        label: { enable: true, labelColor: '#AAA', labelFontSize: 11 },
        numFormat: { type: 'number', fractionDigits: 0 },
      },
      centerText: {
        enable: true,
        titleText: '82%',
        subTitleText: 'Healthy',
      },
    }).build() as any

    expect(segmentSpec.type).toBe('gauge')
    expect(segmentSpec.gauge.type).toBe('gauge')
    expect(segmentSpec.gauge.data.id).not.toBe(segmentSpec.data.id)
    expect(segmentSpec.gauge.padAngle).toBe(3)
    expect(segmentSpec.gauge.cornerRadius).toBe(4)
    expect(segmentSpec.gauge.data.values).toHaveLength(2)
    expect(segmentSpec.gauge.data.values[0].__VSEED_GAUGE_SEGMENT_VALUE__).toBe(50)
    expect(segmentSpec.gauge.segment.style.fill(segmentSpec.gauge.data.values[0])).toBe('#ED8888')
    expect(segmentSpec.gauge.segment.style.fill({})).toBeDefined()
    expect(segmentSpec.gauge.track.visible).toBe(false)
    expect(segmentSpec.pointer.visible).toBe(false)
    expect(segmentSpec.pin.visible).toBe(false)
    expect((segmentSpec.extensionMark as any[]).some((m) => m.type === 'arc')).toBe(false)
    expect((segmentSpec.extensionMark as any[]).some((m) => m.type === 'path')).toBe(false)

    expect(segmentSpec.indicator.content.style.text()).toBe('82%')
    expect(segmentSpec.indicator.content.style.fill).toBe('#123456')
    expect(segmentSpec.indicator.content.style.fontFamily).toBe('"Inter", sans-serif')
    expect(segmentSpec.indicator.content.style.fontSize).toBe(26)
    expect(segmentSpec.indicator.title.style.text()).toBe('Healthy')
    expect(segmentSpec.indicator.title.style.fill).toBe('#654321')
    expect(segmentSpec.indicator.title.style.fontSize).toBe(13)

    const segDatum = segmentSpec.gauge.data.values[0]
    expect(segmentSpec.tooltip.mark.title.value(segDatum)).toBe('segment_1')
    expect(segmentSpec.tooltip.mark.content[0].key(segDatum)).toBe('score')
    expect(segmentSpec.tooltip.mark.content[0].value(segDatum)).toBe('0 ~ 50')

    // Center text can be explicitly disabled via centerText.enable: false
    const noCenterSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 65 }],
      centerText: { enable: false },
    }).build() as any
    expect(noCenterSpec.indicator).toBeUndefined()

    const darkSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      theme: 'dark',
      dataset: [{ value: 65 }],
      axis: { autoFormat: false, subTick: { enable: false } },
    }).build() as any
    expect(darkSegmentSpec.type).toBe('common')
    expect(darkSegmentSpec.series[0].type).toBe('circularProgress')
    expect(darkSegmentSpec.series[0].stack).toBe(true)
    expect(darkSegmentSpec.legends).toBeUndefined()
    expect((darkSegmentSpec.series[0].extensionMark as any[]).filter((m) => m.type === 'symbol')).toHaveLength(5)
    const singleSegPointer = (darkSegmentSpec.series[0].extensionMark as any[]).find((m) => m.type === 'path')
    expect(singleSegPointer.style.visible({}, mockCtx)).toBe(true)

    // Multi-row data-driven gaugeSegment defaults to axis.nice = true (nice max + pointer + discreteLegend)
    const defaultNiceSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      locale: 'zh-CN',
      dataset: [
        { method: '标准级', sales: 600 },
        { method: '二级', sales: 400 },
      ],
      dimensions: [{ id: 'method', encoding: 'color' }],
      measures: [{ id: 'sales', encoding: 'value' }],
    }).build() as any
    expect(defaultNiceSegmentSpec.type).toBe('common')
    expect(defaultNiceSegmentSpec.axes[0].max).toBe(2000)
    expect(defaultNiceSegmentSpec.series[0].type).toBe('circularProgress')
    expect(defaultNiceSegmentSpec.series[0].stack).toBe(true)
    expect(defaultNiceSegmentSpec.legends.type).toBe('discrete')
    expect(defaultNiceSegmentSpec.legends.seriesId).toEqual([GAUGE_SERIES_ID])
    const defaultNicePointer = (defaultNiceSegmentSpec.series[0].extensionMark as any[]).find((m) => m.type === 'path')
    expect(defaultNicePointer.style.visible({}, mockCtx)).toBe(true)

    // Multi-row data-driven gaugeSegment with axis.nice = false fills 100% (max = total, pointer hidden, discreteLegend)
    const dataDrivenSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      locale: 'zh-CN',
      dataset: [
        { method: '标准级', sales: 600 },
        { method: '二级', sales: 400 },
      ],
      dimensions: [{ id: 'method', encoding: 'color' }],
      measures: [{ id: 'sales', encoding: 'value' }],
      axis: { nice: false },
      padAngle: 2,
    }).build() as any
    expect(dataDrivenSegmentSpec.axes[0].max).toBe(1000)
    expect(dataDrivenSegmentSpec.legends.type).toBe('discrete')
    expect(dataDrivenSegmentSpec.legends.seriesId).toEqual([GAUGE_SERIES_ID])
    expect(dataDrivenSegmentSpec.series[0].seriesField).toBe('__Dim_ColorId__')
    expect(dataDrivenSegmentSpec.series[0].progress.style.lineWidth).toBe(2)
    const dataDrivenPointer = (dataDrivenSegmentSpec.series[0].extensionMark as any[]).find((m) => m.type === 'path')
    expect(dataDrivenPointer.style.visible({}, mockCtx)).toBe(false)

    // Native indicator updates dynamically when hovered datum is passed and ignores explicit segment bands
    const seg0 = dataDrivenSegmentSpec.data.values[0]
    expect(dataDrivenSegmentSpec.indicator.content.style.text()).toBe('1,000')
    expect(dataDrivenSegmentSpec.indicator.title.style.text()).toBe('总计')
    expect(dataDrivenSegmentSpec.indicator.content.style.text(seg0)).toBe('600')
    expect(dataDrivenSegmentSpec.indicator.title.style.text(seg0)).toBe('标准级')
    expect(dataDrivenSegmentSpec.indicator.content.style.text({ __VSEED_GAUGE_SEGMENT__: '告警' })).toBe('1,000')
    expect(dataDrivenSegmentSpec.indicator.title.style.text({ __VSEED_GAUGE_SEGMENT__: '告警' })).toBe('总计')

    // Multi-row data-driven gaugeSegment WITH explicit max (via measure encoding) shows pointer at summed total
    const encodedMaxSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { method: 'A', sales: 600, target: 2000 },
        { method: 'B', sales: 400, target: 2000 },
      ],
      dimensions: [{ id: 'method', encoding: 'color' }],
      measures: [
        { id: 'sales', encoding: 'value' },
        { id: 'target', encoding: 'max' },
      ],
    }).build() as any
    expect(encodedMaxSegmentSpec.axes[0].max).toBe(2000)
    const targetPointer = (encodedMaxSegmentSpec.series[0].extensionMark as any[]).find((m) => m.type === 'path')
    expect(targetPointer.style.visible({}, mockCtx)).toBe(true)
    expect(targetPointer.style.angle({}, mockCtx)).toBeCloseTo(-180 + 0.5 * 180 + 90, 5)

    // Pivot gaugeSegment with single-row cells uses type: 'gauge' and omits legend
    const singleCellPivotSegment = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', score: 88 },
        { region: 'West', score: 54 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [{ id: 'score' }],
    }).build() as any
    expect(singleCellPivotSegment.indicators[0].chartSpec.type).toBe('gauge')
    expect(singleCellPivotSegment.indicators[0].chartSpec.axes[0].max).toBe(100)
    expect(singleCellPivotSegment.legends).toBeUndefined()

    // Pivot gaugeSegment with multi-row cells shares max cell total and renders pivotDiscreteLegend
    const pivotSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', method: 'Standard', sales: 60 },
        { region: 'East', method: 'Express', sales: 40 },
        { region: 'West', method: 'Standard', sales: 50 },
        { region: 'West', method: 'Express', sales: 30 },
      ],
      dimensions: [
        { id: 'region', encoding: 'column' },
        { id: 'method', encoding: 'color' },
      ],
      measures: [{ id: 'sales' }],
      axis: { nice: false },
    }).build() as any
    expect(pivotSegmentSpec.indicators[0].chartSpec.type).toBe('gauge')
    expect(pivotSegmentSpec.indicators[0].chartSpec.gauge.type).toBe('gauge')
    expect(pivotSegmentSpec.indicators[0].chartSpec.axes[0].max).toBe(100)
    expect(pivotSegmentSpec.legends.type).toBe('discrete')

    // Pivot gauge indicator renders stateless per-cell text cleanly
    const pivotExtMarks = pivotSegmentSpec.indicators[0].chartSpec.extensionMark as any[]
    const pivotTextMarks = pivotExtMarks.filter((m) => m.type === 'text' && m.zIndex === 999)
    expect(pivotTextMarks).toHaveLength(2)
    const pivotCellCtx = {
      ...mockCtx,
      vchart: {
        getChart: () => ({
          getAllSeries: () => [
            {
              userId: GAUGE_SERIES_ID,
              type: 'circularProgress',
              getViewData: () => ({
                latestData: [
                  { [pivotSegmentSpec.indicators[0].chartSpec.valueField]: 60, __MeaId__: 'sales' },
                  { [pivotSegmentSpec.indicators[0].chartSpec.valueField]: 40, __MeaId__: 'sales' },
                ],
              }),
            },
          ],
        }),
      },
    }
    expect(pivotTextMarks[0].style.text({}, pivotCellCtx)).toBe('100')
    expect(pivotTextMarks[0].style.fontSize({}, pivotCellCtx)).toBe(28)
    expect(pivotTextMarks[0].style.fontSize({}, undefined)).toBe(24)
    expect(pivotTextMarks[0].style.maxLineWidth({}, pivotCellCtx)).toBeGreaterThan(48)
    expect(pivotTextMarks[0].style.maxLineWidth({}, undefined)).toBeUndefined()
    expect(pivotTextMarks[0].style.x({}, pivotCellCtx)).toBe(200)
    expect(pivotTextMarks[0].style.x({}, undefined)).toBe(0)
    expect(pivotTextMarks[0].style.y({}, pivotCellCtx)).toBe(200)
    expect(pivotTextMarks[0].style.y({}, undefined)).toBe(0)
    expect(pivotTextMarks[1].style.text({}, pivotCellCtx)).toBe('总计')
    expect(pivotTextMarks[1].style.maxLineWidth({}, pivotCellCtx)).toBeGreaterThan(48)
    expect(pivotTextMarks[1].style.maxLineWidth({}, undefined)).toBeUndefined()
    expect(pivotTextMarks[1].style.x({}, pivotCellCtx)).toBe(200)
    expect(pivotTextMarks[1].style.x({}, undefined)).toBe(0)
    expect(pivotTextMarks[1].style.y({}, pivotCellCtx)).toBeLessThan(200)
    expect(pivotTextMarks[1].style.y({}, undefined)).toBe(0)

    expect(() =>
      Builder.from({
        chartType: 'gauge',
        dataset: [{ value: 50 }],
        outerRadius: 0.4,
        innerRadius: 0.6,
      }).build(),
    ).toThrow(/Gauge radii must satisfy/)

    const hiddenAxisSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 65 }],
      axis: { enable: false },
    }).build() as any
    expect((hiddenAxisSpec.extensionMark as any[]).filter((m) => m.type === 'symbol')).toHaveLength(0)

    const minimalAxisSpec = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 65 }],
      startAngle: -225,
      endAngle: 45,
      axis: { tick: { enable: false }, label: { enable: false } },
    }).build() as any
    expect(minimalAxisSpec.centerY).toBeUndefined()
    expect(minimalAxisSpec.indicator.offsetY).toBe(0)
    expect((minimalAxisSpec.extensionMark as any[]).filter((m) => m.type === 'symbol')).toHaveLength(0)
  })

  it('supports pivot gauge matrix, detail/tooltip encodings, and missing pointer config guard', () => {
    const pivotSpec = Builder.from({
      chartType: 'gauge',
      dataset: [
        { region: '东北', rate: 6463, extra: 1 },
        { region: '中南', rate: 9700, extra: 2 },
        { region: '华东', rate: 11500, extra: 3 },
      ],
      dimensions: [{ id: 'region', encoding: 'row' }],
      measures: [
        { id: 'rate', encoding: 'value' },
        { id: 'extra', encoding: 'tooltip' },
      ],
    }).build() as any

    expect(pivotSpec.indicators).toBeDefined()
    expect(pivotSpec.indicators[0].chartSpec.type).toBe('gauge')
    expect(pivotSpec.indicators[0].chartSpec.data.values).toBeUndefined()
    expect(pivotSpec.indicators[0].chartSpec.axes[0].max).toBeGreaterThanOrEqual(11500)
    expect(pivotSpec.indicators[0].chartSpec.gauge.clamp).toBe(true)

    const pivotNoCenterSpec = Builder.from({
      chartType: 'gauge',
      dataset: [
        { region: '东北', rate: 6463 },
        { region: '华东', rate: 11500 },
      ],
      dimensions: [{ id: 'region', encoding: 'row' }],
      measures: [{ id: 'rate', encoding: 'value' }],
      centerText: { enable: false },
    }).build() as any
    expect(
      (pivotNoCenterSpec.indicators[0].chartSpec.extensionMark as any[]).filter(
        (m) => m.type === 'text' && m.zIndex === 999,
      ),
    ).toHaveLength(0)

    const withDetailDim = Builder.from({
      chartType: 'gauge',
      dataset: [{ name: 'CPU', tag: 'prod', value: 42, cap: 80 }],
      dimensions: [
        { id: 'name', encoding: 'detail' },
        { id: 'tag', encoding: 'tooltip' },
      ],
      measures: [
        { id: 'value', encoding: 'value' },
        { id: 'cap', encoding: 'tooltip' },
      ],
    }).build() as any
    expect(withDetailDim.type).toBe('gauge')

    expect(gaugePointer({}, { advancedVSeed: { chartType: 'gauge', config: {} } } as any)).toEqual({})
  })

  it('supports multi-series non-pivot gauge with default total and native hover indicator', () => {
    const multiSpec = Builder.from({
      chartType: 'gauge',
      locale: 'zh-CN',
      dataset: [
        { method: '标准级', amount: 60 },
        { method: '二级', amount: 40 },
      ],
      dimensions: [{ id: 'method', alias: '邮寄方式', encoding: 'color' }],
      measures: [{ id: 'amount', alias: '销售额', encoding: 'value' }],
    }).build() as any

    expect(multiSpec.data.values).toHaveLength(2)
    expect(multiSpec.gauge.seriesField).toBeDefined()
    expect(multiSpec.legends.type).toBe('discrete')
    expect(multiSpec.legends.seriesId).toEqual([GAUGE_SERIES_ID])
    const pointerMark = (multiSpec.extensionMark as any[]).find((m) => m.type === 'path')
    expect(pointerMark.style.visible({}, mockCtx)).toBe(false)

    expect(multiSpec.indicator.content.style.text()).toBe('100')
    expect(multiSpec.indicator.title.style.text()).toBe('总计')
    expect(multiSpec.indicator.content.style.text(multiSpec.data.values[0])).toBe('60')
    expect(multiSpec.indicator.title.style.text(multiSpec.data.values[0])).toBe('标准级')
    expect(multiSpec.indicator.content.style.text(undefined)).toBe('100')
    expect(multiSpec.indicator.title.style.text(undefined)).toBe('总计')
  })

  it('supports linearColor continuous color scale for non-pivot and pivot gauges', () => {
    const linearSpec = Builder.from({
      chartType: 'gauge',
      locale: 'zh-CN',
      dataset: [
        { method: '标准级', sales: 9339300, profit: 1200000 },
        { method: '二级', sales: 3200000, profit: 400000 },
        { method: '一级', sales: 2100000, profit: -100000 },
      ],
      dimensions: [{ id: 'method', alias: '邮寄方式', encoding: 'color' }],
      measures: [
        { id: 'sales', alias: '销售额', encoding: 'value' },
        { id: 'profit', alias: '利润', encoding: 'color' },
      ],
    }).build() as any

    expect(linearSpec.color.type).toBe('linear')
    expect(linearSpec.legends.type).toBe('color')
    expect(linearSpec.legends.visible).toBe(true)
    expect(linearSpec.gauge.categoryField).toBe('__Dim_Detail__')
    expect(linearSpec.gauge.seriesField).toBe('__Dim_Color__')

    const datum = linearSpec.data.values[0]
    expect(linearSpec.tooltip.mark.title.value(datum)).toBe('标准级')
    const extraProfitRow = linearSpec.tooltip.mark.content.find((item: any) => item.key === '利润')
    expect(extraProfitRow.visible(datum)).toBe(true)
    expect(extraProfitRow.value(datum)).toBe('120万')
    expect(linearSpec.indicator.title.style.text(datum)).toBe('标准级')
    expect(linearSpec.indicator.content.style.text(datum)).toBe('933.93万')

    const singleLinear = Builder.from({
      chartType: 'gauge',
      locale: 'zh-CN',
      dataset: [{ sales: 9339300, profit: 1200000 }],
      measures: [
        { id: 'sales', alias: '销售额', encoding: 'value' },
        { id: 'profit', alias: '利润', encoding: 'color' },
      ],
    }).build() as any
    expect(singleLinear.indicator.title.style.text()).toBe('销售额')
    expect(singleLinear.tooltip.mark.title.value(singleLinear.data.values[0])).toBe('销售额')

    const pivotLinearSpec = Builder.from({
      chartType: 'gauge',
      locale: 'zh-CN',
      dataset: [
        { province: '吉林', sales: 640200, profit: 80000 },
        { province: '山东', sales: 1586800, profit: 385500 },
      ],
      dimensions: [{ id: 'province', encoding: 'row' }],
      measures: [
        { id: 'sales', encoding: 'value' },
        { id: 'profit', encoding: 'color' },
      ],
    }).build() as any

    expect(pivotLinearSpec.indicators[0].chartSpec.color.type).toBe('linear')
    expect(pivotLinearSpec.indicators[0].chartSpec.color.domain).toEqual([80000, 385500])
    expect(pivotLinearSpec.legends.type).toBe('color')
    expect(pivotLinearSpec.legends.min).toBe(80000)
    expect(pivotLinearSpec.legends.max).toBe(385500)

    const linearSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      locale: 'zh-CN',
      dataset: [
        { method: '标准级', profit: 1261000, discount: 120 },
        { method: '二级', profit: 480000, discount: 40 },
      ],
      dimensions: [{ id: 'method', encoding: 'color' }],
      measures: [
        { id: 'profit', encoding: 'value' },
        { id: 'discount', encoding: 'color' },
      ],
    }).build() as any
    expect(linearSegmentSpec.type).toBe('common')
    expect(linearSegmentSpec.color.type).toBe('linear')
    expect(linearSegmentSpec.legends.type).toBe('color')
    expect(linearSegmentSpec.series[0].type).toBe('circularProgress')
    expect(linearSegmentSpec.series[0].stack).toBe(true)
    expect(linearSegmentSpec.series[0].seriesField).toBe('__Dim_Color__')

    const pivotLinearSegmentSpec = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { province: '吉林', profit: 80000, discount: 15 },
        { province: '山东', profit: 385500, discount: 95 },
      ],
      dimensions: [{ id: 'province', encoding: 'row' }],
      measures: [
        { id: 'profit', encoding: 'value' },
        { id: 'discount', encoding: 'color' },
      ],
    }).build() as any
    expect(pivotLinearSegmentSpec.indicators[0].chartSpec.color.type).toBe('linear')
    expect(pivotLinearSegmentSpec.indicators[0].chartSpec.color.domain).toEqual([15, 95])
    expect(pivotLinearSegmentSpec.legends.type).toBe('color')

    const orderedDatasetSpec = datasetGauge(
      {},
      {
        vseed: { chartType: 'gauge', dataset: [] },
        advancedVSeed: {
          chartType: 'gauge',
          dataset: [{ __Dim_ColorId__: 'A', __MeaValue__: 10 }],
          analysis: { orderMapping: { __Dim_ColorId__: ['B', 'A'] } },
          datasetReshapeInfo: [{ id: 'gauge', unfoldInfo: { encodingColorId: '__Dim_ColorId__' } }],
        },
      } as any,
    ) as any
    expect(orderedDatasetSpec.data.fields.__Dim_ColorId__).toEqual({
      sortIndex: 0,
      domain: ['B', 'A'],
      lockStatisticsByDomain: true,
    })

    const noLegendPassthrough = gaugeDiscreteLegend(
      {},
      {
        advancedVSeed: {
          chartType: 'gauge',
          config: {},
          datasetReshapeInfo: [{ unfoldInfo: { colorItems: ['A', 'B'] } }],
        },
      } as any,
    )
    expect(noLegendPassthrough).toEqual({})
    expect(gaugeSegmentPointer({}, { advancedVSeed: { chartType: 'gaugeSegment', config: {} } } as any)).toEqual({})

    // Verify pivotGridStyle borderLineWidth treats gauge & gaugeSegment as noYAxis polar charts
    const pivotGaugeBorder = pivotSpecForGridCheck()
    expect(pivotGaugeBorder.theme.bodyStyle.borderLineWidth({ row: 0, col: 1, table: { colCount: 2 } })).toEqual([
      0, 0, 0, 0,
    ])
    expect(pivotGaugeBorder.theme.bodyStyle.borderLineWidth({ row: 1, col: 2, table: { colCount: 3 } })).toEqual([
      1, 0, 0, 1,
    ])
    expect(pivotGaugeBorder.theme.headerStyle.borderLineWidth({ row: 0, col: 0 })).toEqual([0, 0, 1, 0])
    expect(pivotGaugeBorder.theme.headerStyle.borderLineWidth({ row: 0, col: 1 })).toEqual([0, 0, 1, 1])
    expect(pivotGaugeBorder.theme.rowHeaderStyle.borderLineWidth({ row: 0 })).toEqual([0, 1, 0, 0])
    expect(pivotGaugeBorder.theme.rowHeaderStyle.borderLineWidth({ row: 1 })).toEqual([1, 1, 0, 0])
    expect(pivotGaugeBorder.theme.rightFrozenStyle.borderLineWidth({ row: 0 })).toEqual([0, 0, 0, 1])
    expect(pivotGaugeBorder.theme.rightFrozenStyle.borderLineWidth({ row: 1 })).toEqual([1, 0, 0, 1])

    // Verify animation: { enable: false } disables pointer animation too
    const noAnimGaugeSpec = Builder.from({
      chartType: 'gauge',
      animation: { enable: false },
      dataset: [{ metric: 'SLA', value: 78 }],
    }).build() as any
    const noAnimPointer = (noAnimGaugeSpec.extensionMark as any[]).find((m) => m.type === 'path')
    expect(noAnimPointer.animation).toBe(false)
    expect(noAnimPointer.animationAppear).toBeUndefined()

    const darkBgPadSegSpec = Builder.from({
      chartType: 'gaugeSegment',
      backgroundColor: '#111827',
      padAngle: 2,
      track: { enable: false },
      dataset: [
        { k: 'A', v: 30 },
        { k: 'B', v: 70 },
      ],
      dimensions: [{ id: 'k', encoding: 'color' }],
      measures: [{ id: 'v', encoding: 'value' }],
    }).build() as any
    expect(darkBgPadSegSpec.series[0].progress.style.stroke).toBe('#111827')
    expect(darkBgPadSegSpec.series[0].track.visible).toBe(false)

    const pivotCustomCenterSpec = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', score: 88 },
        { region: 'West', score: 54 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [{ id: 'score', encoding: 'value' }],
      centerText: { titleText: 'Fixed', subTitleText: 'Sub' },
      legend: { enable: false },
    }).build() as any
    const customPivotTextMarks = (pivotCustomCenterSpec.indicators[0].chartSpec.extensionMark as any[]).filter(
      (m) => m.type === 'text' && m.zIndex === 999,
    )
    expect(customPivotTextMarks[0].style.text({}, mockCtx)).toBe('Fixed')
    expect(customPivotTextMarks[1].style.text({}, mockCtx)).toBe('Sub')

    // pivotGaugeIndicator falls back to allSeries[0] when main series has no non-segment rows
    const pivotBandSpec = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', score: 88 },
        { region: 'West', score: 54 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [{ id: 'score', encoding: 'value' }],
      segments: [{ value: 100, color: '#4EC0B3', label: 'OK' }],
    }).build() as any
    const bandPivotTextMarks = (pivotBandSpec.indicators[0].chartSpec.extensionMark as any[]).filter(
      (m) => m.type === 'text' && m.zIndex === 999,
    )
    const fallbackCtx = {
      ...mockCtx,
      vchart: {
        getChart: () => ({
          getAllSeries: () => [
            {
              type: 'gaugePointer',
              getViewData: () => ({
                latestData: [{ [pivotBandSpec.indicators[0].chartSpec.valueField]: 88, __MeaId__: 'score' }],
              }),
            },
            {
              userId: GAUGE_SERIES_ID,
              type: 'gauge',
              getViewData: () => ({
                latestData: [{ __VSEED_GAUGE_SEGMENT__: 'OK', __VSEED_GAUGE_SEGMENT_VALUE__: 100 }],
              }),
            },
          ],
        }),
      },
    }
    expect(bandPivotTextMarks[0].style.text({}, fallbackCtx)).toBe('88')

    // colorLegend disabled & positions on linearColor gauge
    const disabledLinearLegend = Builder.from({
      chartType: 'gauge',
      dataset: [
        { k: 'A', v: 60, c: 10 },
        { k: 'B', v: 40, c: 20 },
      ],
      dimensions: [{ id: 'k', encoding: 'color' }],
      measures: [
        { id: 'v', encoding: 'value' },
        { id: 'c', encoding: 'color' },
      ],
      legend: { enable: false },
    }).build() as any
    expect(disabledLinearLegend.legends.visible).toBe(false)

    // Pointer, innerTrack, axis callbacks (with ctx, compact ctx, undefined ctx, custom animation params, subTick disabled)
    const detailedGaugeSpec = Builder.from({
      chartType: 'gauge',
      locale: 'zh-CN',
      dataset: [{ metric: 'SLA', value: 78 }],
      centerText: { titleText: '78%', subTitleText: '达标率', titleFontSize: 26 },
      axis: {
        numFormat: { type: 'percent', fractionDigits: 0 },
        subTick: { enable: false },
      },
      animation: {
        enable: true,
        params: {
          appear: { duration: 600, ease: 'linear' },
          update: { duration: 300, ease: 'quadOut' },
        },
      },
    }).build() as any
    expect(detailedGaugeSpec.indicator.title.style.text()).toBe('达标率')
    expect(detailedGaugeSpec.indicator.content.style.text()).toBe('78%')
    expect(detailedGaugeSpec.indicator.content.style.fontSize).toBe(26)

    const detailedMarks = detailedGaugeSpec.extensionMark as any[]
    const innerArc = detailedMarks.find((m) => m.type === 'arc')
    expect(innerArc.style.outerRadius({}, mockCtx)).toBeGreaterThan(0)
    expect(innerArc.style.outerRadius({}, undefined)).toBe(0)
    expect(innerArc.style.innerRadius({}, mockCtx)).toBeGreaterThan(0)
    expect(innerArc.style.innerRadius({}, undefined)).toBe(0)
    expect(innerArc.style.x({}, mockCtx)).toBe(200)
    expect(innerArc.style.x({}, undefined)).toBe(0)
    expect(innerArc.style.y({}, mockCtx)).toBe(200)
    expect(innerArc.style.y({}, undefined)).toBe(0)

    const customAnimPointer = detailedMarks.find((m) => m.type === 'path')
    expect(customAnimPointer.animationAppear.duration).toBe(600)
    expect(customAnimPointer.animationAppear.easing).toBe('linear')
    expect(customAnimPointer.animationUpdate.duration).toBe(300)
    expect(customAnimPointer.animationUpdate.easing).toBe('quadOut')
    expect(customAnimPointer.style.path({}, mockCtx)).toContain('M 0')
    expect(customAnimPointer.style.path({}, undefined)).toContain('M 0')
    expect(customAnimPointer.style.anchor({}, mockCtx)).toEqual([200, 200])
    expect(customAnimPointer.style.anchor({}, undefined)).toEqual([0, 0])
    expect(customAnimPointer.style.x({}, mockCtx)).toBe(200)
    expect(customAnimPointer.style.x({}, undefined)).toBe(0)
    expect(customAnimPointer.style.y({}, mockCtx)).toBeLessThan(200)
    expect(customAnimPointer.style.y({}, undefined)).toBe(0)
    expect(customAnimPointer.style.angle({ __MeaValue__: 'bad' }, undefined)).toBeTypeOf('number')

    // Compact tick layout vs normal tick layout callbacks
    const tickSymbols = detailedMarks.filter((m) => m.type === 'symbol')
    expect(tickSymbols).toHaveLength(5)
    expect(tickSymbols[0].style.x({}, mockCtx)).toBeTypeOf('number')
    expect(tickSymbols[0].style.y({}, mockCtx)).toBeTypeOf('number')

    const compactCtx = { getCenter: () => ({ x: 60, y: 60 }), getLayoutRadius: () => 40 }
    const tickTexts = detailedMarks.filter((m) => m.type === 'text')
    expect(tickTexts[0].style.visible({}, compactCtx)).toBe(true)
    expect(tickTexts[2].style.visible({}, compactCtx)).toBe(false)
    expect(tickTexts[0].style.x({}, compactCtx)).toBeTypeOf('number')
    expect(tickTexts[0].style.y({}, compactCtx)).toBe(68)
    expect(tickTexts[0].style.textAlign({}, compactCtx)).toBe('center')
    expect(tickTexts[0].style.textBaseline({}, compactCtx)).toBe('top')
    expect(tickTexts[2].style.x({}, mockCtx)).toBeTypeOf('number')
    expect(tickTexts[2].style.y({}, mockCtx)).toBeTypeOf('number')
    expect(tickTexts[2].style.textAlign({}, mockCtx)).toBeTypeOf('string')
    expect(tickTexts[2].style.textBaseline({}, mockCtx)).toBeTypeOf('string')
    expect(tickTexts[0].style.fontSize({}, compactCtx)).toBeLessThanOrEqual(12)

    // Axis autoFormat: false uses measure formatter & track.enable: false skips inner track
    const noAutoFormatNoTrack = Builder.from({
      chartType: 'gauge',
      dataset: [{ score: 75 }],
      measures: [{ id: 'score', numFormat: { type: 'number', fractionDigits: 1 } }],
      axis: { autoFormat: false },
      track: { enable: false },
    }).build() as any
    expect((noAutoFormatNoTrack.extensionMark as any[]).filter((m) => m.type === 'arc')).toHaveLength(0)

    // Non-semi-circle pivot gauge with explicit titleFontSize
    const fullCirclePivot = Builder.from({
      chartType: 'gauge',
      startAngle: -225,
      endAngle: 45,
      centerText: { titleFontSize: 20 },
      dataset: [
        { region: 'A', score: 45 },
        { region: 'B', score: 85 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [{ id: 'score', encoding: 'value' }],
    }).build() as any
    const fullPivotTexts = (fullCirclePivot.indicators[0].chartSpec.extensionMark as any[]).filter(
      (m) => m.type === 'text' && m.zIndex === 999,
    )
    expect(fullPivotTexts[0].style.textBaseline).toBe('middle')
    expect(fullPivotTexts[0].style.fontSize({}, mockCtx)).toBe(20)
    expect(fullPivotTexts[1].style.y({}, mockCtx)).toBeLessThan(200)

    // Reshape segment field pipes empty / missing valueField guards
    expect(attachGaugeSegmentFields({ dataset: [] } as any, {} as any)).toEqual({ dataset: [] })
    expect(attachPivotGaugeSegmentFields({ dataset: [] } as any, {} as any)).toEqual({ dataset: [] })
    expect(
      attachPivotGaugeSegmentFields(
        { dataset: [[{ v: 10 }]], datasetReshapeInfo: [{}] } as any,
        {} as any,
      ).dataset,
    ).toEqual([[{ v: 10 }]])

    // Explicit segments omit colorLegend on both standalone and pivot gaugeSegment even with a color measure
    const bandWithColorMeasure = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [{ value: 84, heat: 0.8 }],
      measures: [
        { id: 'value', encoding: 'value' },
        { id: 'heat', encoding: 'color' },
      ],
      segments: [{ value: 100, color: '#4EC0B3', label: 'OK' }],
    }).build() as any
    expect(bandWithColorMeasure.legends).toBeUndefined()

    const pivotBandWithColorMeasure = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', value: 84, heat: 0.8 },
        { region: 'West', value: 52, heat: 0.3 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [
        { id: 'value', encoding: 'value' },
        { id: 'heat', encoding: 'color' },
      ],
      segments: [{ value: 100, color: '#4EC0B3', label: 'OK' }],
    }).build() as any
    expect(pivotBandWithColorMeasure.legends).toBeUndefined()

    // regionPadding works on standalone gauge/gaugeSegment, and pivot gauge defaults to region[0].padding = 10
    const paddedGauge = Builder.from({
      chartType: 'gauge',
      dataset: [{ value: 0.35 }],
      regionPadding: 24,
    }).build() as any
    expect(paddedGauge.region[0].padding).toBe(24)
    expect(paddedGauge.axes[0].max).toBe(1)

    const defaultPivotPadding = Builder.from({
      chartType: 'gauge',
      dataset: [
        { region: 'East', value: 40 },
        { region: 'West', value: 80 },
      ],
      dimensions: [{ id: 'region', encoding: 'column' }],
      measures: [{ id: 'value' }],
    }).build() as any
    expect(defaultPivotPadding.indicators[0].chartSpec.region[0].padding).toBe(10)

    const negativePivotSegment = Builder.from({
      chartType: 'gaugeSegment',
      dataset: [
        { region: 'East', cat: 'A', value: -10 },
        { region: 'East', cat: 'B', value: -5 },
      ],
      dimensions: [
        { id: 'region', encoding: 'column' },
        { id: 'cat', encoding: 'color' },
      ],
      measures: [{ id: 'value' }],
      axis: { nice: false, zero: false },
    }).build() as any
    expect(negativePivotSegment.indicators[0].chartSpec.axes[0].min).toBe(0)
    expect(negativePivotSegment.indicators[0].chartSpec.axes[0].max).toBe(100)

    // Threshold pivot gaugeSegment resolves cell records from vchart DataSet instead of synthetic threshold band series
    const pivotThresholdTexts = (pivotBandWithColorMeasure.indicators[0].chartSpec.extensionMark as any[]).filter(
      (m) => m.type === 'text' && m.zIndex === 999,
    )
    const thresholdDataId = pivotBandWithColorMeasure.indicators[0].chartSpec.data.id
    const thresholdValueField = pivotBandWithColorMeasure.indicators[0].chartSpec.valueField
    const syntheticBandOnlySeries = [
      {
        userId: GAUGE_SERIES_ID,
        type: 'gauge',
        getViewData: () => ({
          latestData: [{ __VSEED_GAUGE_SEGMENT__: 'OK', __VSEED_GAUGE_SEGMENT_VALUE__: 100 }],
        }),
      },
    ]
    const thresholdCellCtx = {
      ...mockCtx,
      vchart: {
        getDataSet: () => ({
          getDataView: (id: string) =>
            id === thresholdDataId ? { latestData: [{ [thresholdValueField]: 84, __MeaId__: 'value' }] } : undefined,
        }),
        getChart: () => ({ getAllSeries: () => syntheticBandOnlySeries }),
      },
    }
    expect(pivotThresholdTexts[0].style.text({}, thresholdCellCtx)).toBe('84')
    expect(
      pivotThresholdTexts[0].style.text(
        {},
        { ...mockCtx, vchart: { getChart: () => ({ getAllSeries: () => syntheticBandOnlySeries }) } },
      ),
    ).not.toBe('')

    // Streaming extrema handles 200,000+ rows without RangeError: Maximum call stack size exceeded
    const largeRows = Array.from({ length: 200000 }, (_, idx) => ({
      value: idx + 1,
      low: 0,
      high: 250000,
    }))
    const largeRangeSpec = Builder.from({
      chartType: 'gauge',
      dataset: largeRows,
      measures: [
        { id: 'value', encoding: 'value' },
        { id: 'low', encoding: 'min' },
        { id: 'high', encoding: 'max' },
      ],
    }).build() as any
    expect(largeRangeSpec.axes[0].min).toBe(0)
    expect(largeRangeSpec.axes[0].max).toBe(250000)
  })
})

function pivotSpecForGridCheck() {
  return Builder.from({
    chartType: 'gaugeSegment',
    dataset: [
      { rowDim: 'R1', colDim: 'C1', value: 75 },
      { rowDim: 'R2', colDim: 'C2', value: 50 },
    ],
    dimensions: [
      { id: 'rowDim', encoding: 'row' },
      { id: 'colDim', encoding: 'column' },
    ],
    measures: [{ id: 'value', encoding: 'value' }],
  }).build() as any
}
