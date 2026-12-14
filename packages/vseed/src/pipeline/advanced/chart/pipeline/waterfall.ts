import type { AdvancedPipeline } from 'src/types'
import {
  annotationWithRange,
  buildMeasures,
  defaultDimensions,
  defaultEncodingForWaterfall,
  defaultMeasureId,
  defaultMeasures,
  encodingAdapter,
  encodingForWaterfall,
  initAdvancedVSeed,
  markStyle,
  page,
  pickDimensionsForReshape,
  pivotAdapter,
  pivotReshapeWithEncoding,
  rejectPivotAnnotationAreaRange,
  reshapeWithEncoding,
  sortLegend,
  sortXBandAxis,
  theme,
  waterfallConfig,
} from '../pipes'

export const waterfallAdvancedPipeline: AdvancedPipeline = [
  page,
  initAdvancedVSeed,
  defaultMeasures,
  defaultDimensions,
  defaultMeasureId,

  encodingAdapter(
    [buildMeasures(['yAxis', 'detail']), defaultEncodingForWaterfall],
    [buildMeasures(['yAxis', 'detail']), encodingForWaterfall, pickDimensionsForReshape],
  ),
  pivotAdapter([reshapeWithEncoding], [pivotReshapeWithEncoding]),

  sortXBandAxis,
  sortLegend,
  waterfallConfig,
  theme,
  markStyle,
  pivotAdapter([annotationWithRange], [annotationWithRange, rejectPivotAnnotationAreaRange]),
]
