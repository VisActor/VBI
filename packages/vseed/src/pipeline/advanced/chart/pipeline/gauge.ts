import type { AdvancedPipeline } from 'src/types'
import {
  buildMeasures,
  defaultDimensions,
  defaultEncodingForGauge,
  defaultMeasureId,
  defaultMeasures,
  encodingAdapter,
  encodingForGauge,
  gaugeConfig,
  gaugeGeometryConfig,
  initAdvancedVSeed,
  page,
  pickDimensionsForReshape,
  pivotAdapter,
  pivotReshapeWithEncoding,
  reshapeWithEncoding,
  theme,
} from '../pipes'

export const gaugeAdvancedPipeline: AdvancedPipeline = [
  page,
  initAdvancedVSeed,
  defaultMeasures,
  defaultDimensions,
  defaultMeasureId,

  encodingAdapter(
    [buildMeasures(['value', 'detail'], ['min', 'max']), defaultEncodingForGauge],
    [buildMeasures(['value', 'detail'], ['min', 'max']), encodingForGauge, pickDimensionsForReshape],
  ),
  pivotAdapter([reshapeWithEncoding], [pivotReshapeWithEncoding]),

  gaugeConfig,
  gaugeGeometryConfig,
  theme,
]
