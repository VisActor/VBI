import { unique } from 'remeda'
import { ORIGINAL_DATA } from 'src/dataReshape'
import { createFormatterByDimension, createFormatterByMeasure, findMeasureById } from 'src/pipeline/utils'
import type { Datum, Dimension, Dimensions, GaugeConfig, Measure, Measures, VChartSpecPipe } from 'src/types'
import { isLinearColor } from '../color/colorAdapter'
import { GAUGE_SEGMENT_CATEGORY, GAUGE_SEGMENT_RANGE, GAUGE_SEGMENT_VALUE } from '../markStyle/gaugeSegmentArc'
import { updateTooltipElement } from './tooltipElement'
import { getTooltipStyle } from './tooltipStyle'

const readDatumField = (datum: Datum | undefined, id: string): unknown => {
  if (!datum) return undefined
  if (datum[id] != null) return datum[id]
  return (datum[ORIGINAL_DATA] as Datum | undefined)?.[id]
}

export const tooltipGauge: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { chartType, datasetReshapeInfo, dimensions = [], measures = [], encoding, locale } = advancedVSeed
  const config = advancedVSeed.config[chartType] as GaugeConfig
  const tooltipConfig = config.tooltip!
  const { foldInfo, unfoldInfo } = datasetReshapeInfo[0]
  const firstMeasureId = Object.keys(foldInfo.foldMap)[0]
  const primaryMeasure = firstMeasureId
    ? findMeasureById(measures as Measures, firstMeasureId)
    : (measures[0] as Measure)
  const linearColorActive = isLinearColor(advancedVSeed, vseed)

  const extraTooltipIds = unique(encoding.tooltip ?? [])

  return {
    ...spec,
    tooltip: {
      visible: tooltipConfig.enable !== false,
      style: getTooltipStyle(tooltipConfig),
      mark: {
        title: {
          visible: true,
          value: (datum?: Datum) => {
            if (!datum) return ''
            if (datum[GAUGE_SEGMENT_CATEGORY] != null) {
              return String(datum[GAUGE_SEGMENT_CATEGORY])
            }
            if (linearColorActive) {
              const detailValue = datum[unfoldInfo.encodingDetail]
              const measureId = String(datum[foldInfo.measureId] ?? '')
              if (detailValue != null && detailValue !== '' && String(detailValue) !== measureId) {
                return String(detailValue)
              }
              return String(datum[foldInfo.measureName] ?? '')
            }
            const colorKey = String(datum[unfoldInfo.encodingColorId] ?? '')
            return unfoldInfo.colorIdMap[colorKey]?.alias ?? String(datum[foldInfo.measureName] ?? '')
          },
        },
        content: [
          {
            hasShape: true,
            key: (datum?: Datum) => {
              if (!datum) return ''
              if (datum[GAUGE_SEGMENT_CATEGORY] != null) {
                return primaryMeasure?.alias ?? ''
              }
              const measureId = String(datum[foldInfo.measureId] ?? '')
              return foldInfo.foldMap[measureId] ?? String(datum[foldInfo.measureName] ?? '')
            },
            value: (datum?: Datum) => {
              if (!datum) return ''
              if (datum[GAUGE_SEGMENT_CATEGORY] != null) {
                return String(datum[GAUGE_SEGMENT_RANGE] ?? datum[GAUGE_SEGMENT_VALUE] ?? '')
              }
              const rawValue = datum[foldInfo.measureValue]
              if (rawValue == null) return ''
              const measureId = String(datum[foldInfo.measureId] ?? '')
              const measure = findMeasureById(measures as Measures, measureId) ?? (measures[0] as Measure)
              return createFormatterByMeasure(measure)(rawValue as number | string)
            },
          },
          ...extraTooltipIds.map((id) => {
            const dim = (dimensions as Dimensions).find((item: Dimension) => item.id === id)
            const mea = findMeasureById(measures as Measures, id)
            return {
              hasShape: false,
              visible: (datum?: Datum) => {
                if (mea && datum?.[foldInfo.measureId] === id) return false
                return readDatumField(datum, id) != null
              },
              key: dim?.alias ?? mea?.alias ?? id,
              value: (datum?: Datum) => {
                const raw = readDatumField(datum, id)
                if (raw == null) return ''
                return dim
                  ? createFormatterByDimension(dim, locale)(raw as string | number)
                  : createFormatterByMeasure(mea)(raw as string | number)
              },
            }
          }),
        ],
      },
      updateElement: updateTooltipElement,
    },
  }
}
