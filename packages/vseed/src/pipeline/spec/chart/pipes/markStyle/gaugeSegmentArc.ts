import type { IGaugeChartSpec } from '@visactor/vchart'
import {
  autoFormatter,
  createFormatterByMeasure,
  findMeasureById,
  GAUGE_CUMULATIVE_VALUE_FIELD,
  GAUGE_STACK_RING_FIELD,
} from 'src/pipeline/utils'
import type { Datum, GaugeSegmentConfig, Measure, Measures, SpecPipelineContext, VChartSpecPipe } from 'src/types'
import { getColorField } from '../color/colorAdapter'
import { hasExplicitGaugeSegments, resolveGaugeSegmentRange } from '../dataset/datasetGauge'
import { GAUGE_SERIES_ID } from '../init/gauge'
import { getGaugeGeometry, isSemiCircleGauge } from './gaugeGeometryUtils'

export const GAUGE_SEGMENT_CATEGORY = '__VSEED_GAUGE_SEGMENT__'
export const GAUGE_SEGMENT_VALUE = '__VSEED_GAUGE_SEGMENT_VALUE__'
export const GAUGE_SEGMENT_COLOR = '__VSEED_GAUGE_SEGMENT_COLOR__'
export const GAUGE_SEGMENT_RANGE = '__VSEED_GAUGE_SEGMENT_RANGE__'

const gaugeDataSegment: VChartSpecPipe = (spec, context: SpecPipelineContext) => {
  const { advancedVSeed, vseed } = context
  const { datasetReshapeInfo } = advancedVSeed
  const config = advancedVSeed.config[advancedVSeed.chartType] as GaugeSegmentConfig
  const { id, foldInfo } = datasetReshapeInfo[0]
  const { outerRadius, innerRadius, startAngle, endAngle } = getGaugeGeometry(config)
  const semiCircle = isSemiCircleGauge(startAngle, endAngle)
  const trackEnable = config.track?.enable !== false
  const trackStyle = {
    fill: config.track?.color as string | undefined,
    fillOpacity: config.track?.opacity ?? 1,
  }
  const padAngle = Math.max(0, config.padAngle ?? 0)
  const separatorStroke =
    config.backgroundColor && config.backgroundColor !== 'transparent' ? config.backgroundColor : '#fff'

  // Standalone data-driven segments use VChart's CommonChart (which includes StackChartMixin)
  // so CircularProgressSeries stacks natively with legend filtering and native indicator hover.
  return {
    ...spec,
    type: 'common',
    series: [
      {
        id: GAUGE_SERIES_ID,
        type: 'circularProgress',
        dataId: id,
        categoryField: GAUGE_STACK_RING_FIELD,
        radiusField: GAUGE_STACK_RING_FIELD,
        valueField: foldInfo.measureValue,
        seriesField: getColorField(advancedVSeed, vseed),
        stack: true,
        clamp: true,
        outerRadius,
        innerRadius,
        startAngle,
        endAngle,
        ...(semiCircle ? { centerY: '72%', layoutRadius: 'auto' } : {}),
        roundCap: config.roundCap ?? false,
        cornerRadius: config.cornerRadius ?? 0,
        hover: true,
        progress: {
          ...(padAngle > 0
            ? {
                style: {
                  stroke: separatorStroke,
                  lineWidth: Math.min(6, Math.max(1, padAngle)),
                },
              }
            : {}),
          state: {
            hover: {
              fillOpacity: 1,
            },
            hover_reverse: {
              fillOpacity: 0.35,
            },
          },
        },
        track: {
          visible: trackEnable,
          style: trackStyle,
        },
      },
    ],
  } as unknown as IGaugeChartSpec
}

const pivotGaugeDataSegment: VChartSpecPipe = (spec, context: SpecPipelineContext) => {
  const { advancedVSeed, vseed } = context
  const { datasetReshapeInfo } = advancedVSeed
  const config = advancedVSeed.config[advancedVSeed.chartType] as GaugeSegmentConfig
  const { id } = datasetReshapeInfo[0]
  const trackEnable = config.track?.enable !== false
  const trackStyle = {
    fill: config.track?.color as string | undefined,
    fillOpacity: config.track?.opacity ?? 1,
  }
  const padAngle = Math.max(0, config.padAngle ?? 0)

  // PivotChart requires type: 'gauge' so VTable treats each cell as polar rather than cartesian.
  // Precomputed cumulative upper bounds let VChart's native GaugeSeries render segments without reflection.
  return {
    ...spec,
    gauge: {
      id: GAUGE_SERIES_ID,
      type: 'gauge',
      dataId: id,
      categoryField: GAUGE_STACK_RING_FIELD,
      valueField: GAUGE_CUMULATIVE_VALUE_FIELD,
      seriesField: getColorField(advancedVSeed, vseed),
      padAngle,
      clamp: true,
      roundCap: config.roundCap ?? false,
      cornerRadius: config.cornerRadius ?? 0,
      hover: true,
      segment: {
        style: {
          cornerRadius: config.cornerRadius ?? 0,
        },
        state: {
          hover: {
            fillOpacity: 1,
          },
          hover_reverse: {
            fillOpacity: 0.35,
          },
        },
      },
      track: {
        visible: trackEnable,
        style: trackStyle,
      },
    },
  } as unknown as IGaugeChartSpec
}

const gaugeBandSegment: VChartSpecPipe = (spec, context: SpecPipelineContext) => {
  const { advancedVSeed } = context
  const { datasetReshapeInfo, measures = [], locale } = advancedVSeed
  const config = advancedVSeed.config[advancedVSeed.chartType] as GaugeSegmentConfig
  const colorScheme = config.color!.colorScheme!
  const { foldInfo } = datasetReshapeInfo[0]
  const { min } = resolveGaugeSegmentRange(advancedVSeed)
  const trackEnable = config.track?.enable !== false
  const trackStyle = {
    fill: config.track?.color as string | undefined,
    fillOpacity: config.track?.opacity ?? 1,
  }

  const segments = [...config.segments!].sort((a, b) => a.value - b.value)
  const firstMeasureId = Object.keys(foldInfo.foldMap)[0]
  const measure = firstMeasureId ? findMeasureById(measures as Measures, firstMeasureId) : (measures[0] as Measure)
  const rangeFormatter = measure?.numFormat
    ? createFormatterByMeasure(measure)
    : (v: number | string) => autoFormatter(v, locale)

  let prevValue = min
  const segmentValues = segments.map((segment, index) => {
    const startText = rangeFormatter(prevValue)
    const endText = rangeFormatter(segment.value)
    prevValue = segment.value
    return {
      [GAUGE_SEGMENT_CATEGORY]: segment.label ?? `segment_${index + 1}`,
      [GAUGE_SEGMENT_VALUE]: segment.value,
      [GAUGE_SEGMENT_COLOR]: segment.color ?? colorScheme[index % colorScheme.length],
      [GAUGE_SEGMENT_RANGE]: `${startText} ~ ${endText}`,
    }
  })

  return {
    ...spec,
    gauge: {
      id: GAUGE_SERIES_ID,
      type: 'gauge',
      data: {
        id: '__vseed_gauge_segment_data__',
        values: segmentValues,
      },
      categoryField: GAUGE_SEGMENT_CATEGORY,
      valueField: GAUGE_SEGMENT_VALUE,
      padAngle: config.padAngle ?? 0,
      roundCap: config.roundCap ?? false,
      cornerRadius: config.cornerRadius ?? 0,
      segment: {
        style: {
          cornerRadius: config.cornerRadius ?? 0,
          fill: (datum: Datum) => String(datum[GAUGE_SEGMENT_COLOR] ?? colorScheme[0]),
        },
      },
      track: {
        visible: trackEnable,
        style: trackStyle,
      },
    },
  } as unknown as IGaugeChartSpec
}

export const gaugeSegmentArc: VChartSpecPipe = (spec, context) =>
  hasExplicitGaugeSegments(context.advancedVSeed) ? gaugeBandSegment(spec, context) : gaugeDataSegment(spec, context)

export const pivotGaugeSegmentArc: VChartSpecPipe = (spec, context) =>
  hasExplicitGaugeSegments(context.advancedVSeed)
    ? gaugeBandSegment(spec, context)
    : pivotGaugeDataSegment(spec, context)
