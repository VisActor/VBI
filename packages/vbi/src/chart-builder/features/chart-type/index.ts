export { ChartTypeBuilder, type ChangeChartTypeOptions } from './chart-type-builder'
export {
  getRecommendedDimensionEncodingsForChartType,
  getSupportedDimensionEncodingsForChartType,
  type SupportedDimensionEncoding,
} from './dimension-encoding'
export {
  getRecommendedMeasureEncodingsForChartType,
  getSupportedMeasureEncodingsForChartType,
  type SupportedMeasureEncoding,
} from './measure-encoding'
export {
  getAvailableChartTypes,
  getMissingRequiredChannels,
  getRequiredChannelsForChartType,
  getSupportedAggregatesForFieldType,
  type ChartChannelValidationInput,
  type ChartRequiredChannels,
  type VBIFieldType,
} from './metadata'
export {
  transitionDimensionEncodings,
  transitionMeasureEncodings,
  type EncodingPreferenceMap,
  type EncodingPreferenceRecord,
  type EncodingTransitionItem,
} from './transition'
