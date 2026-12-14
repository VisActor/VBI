import type { AdvancedPipeline } from 'src/types'
import {
  attachGaugeSegmentFields,
  attachPivotGaugeSegmentFields,
  buildMeasures,
  defaultDimensions,
  defaultEncodingForGauge,
  defaultMeasureId,
  defaultMeasures,
  encodingAdapter,
  encodingForGauge,
  gaugeGeometryConfig,
  gaugeSegmentConfig,
  initAdvancedVSeed,
  page,
  pickDimensionsForReshape,
  pivotAdapter,
  pivotReshapeWithEncoding,
  reshapeWithEncoding,
  theme,
} from '../pipes'

export const gaugeSegmentAdvancedPipeline: AdvancedPipeline = [
  page,
  initAdvancedVSeed,
  defaultMeasures,
  defaultDimensions,
  defaultMeasureId,

  encodingAdapter(
    [buildMeasures(['value', 'detail'], ['min', 'max']), defaultEncodingForGauge],
    [buildMeasures(['value', 'detail'], ['min', 'max']), encodingForGauge, pickDimensionsForReshape],
  ),
  pivotAdapter(
    [reshapeWithEncoding, attachGaugeSegmentFields],
    [pivotReshapeWithEncoding, attachPivotGaugeSegmentFields],
  ),

  gaugeSegmentConfig,
  gaugeGeometryConfig,
  theme,
]
