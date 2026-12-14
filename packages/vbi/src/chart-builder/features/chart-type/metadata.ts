import { ChartTypeEnum } from '@visactor/vseed'
import type { SupportedDimensionEncoding } from './dimension-encoding'
import type { SupportedMeasureEncoding } from './measure-encoding'
import { VBI_DIMENSION_DATE_AGGREGATE_FUNCS } from 'src/types/queryDSL/dimensions/aggregate'
import { VBI_MEASURE_SIMPLE_AGGREGATE_FUNCS } from 'src/types/queryDSL/measures/aggregate'

export type VBIFieldType = 'string' | 'number' | 'date' | 'datetime' | 'timestamp'

export interface ChartRequiredChannels {
  dimensions: SupportedDimensionEncoding[]
  measures: SupportedMeasureEncoding[]
}

export interface ChartChannelValidationInput {
  dimensions?: ReadonlyArray<{ encoding?: string }>
  measures?: ReadonlyArray<{ encoding?: string }>
  calculations?: ReadonlyArray<{ encoding?: string }>
}

const AVAILABLE_CHART_TYPES: readonly string[] = [
  ChartTypeEnum.Table,
  ChartTypeEnum.PivotTable,
  ChartTypeEnum.Column,
  ChartTypeEnum.ColumnParallel,
  ChartTypeEnum.ColumnPercent,
  ChartTypeEnum.Bar,
  ChartTypeEnum.BarParallel,
  ChartTypeEnum.BarPercent,
  ChartTypeEnum.Line,
  ChartTypeEnum.Area,
  ChartTypeEnum.AreaPercent,
  ChartTypeEnum.DualAxis,
  ChartTypeEnum.Waterfall,
  ChartTypeEnum.Scatter,
  ChartTypeEnum.Pie,
  ChartTypeEnum.Donut,
  ChartTypeEnum.Rose,
  ChartTypeEnum.RoseParallel,
  ChartTypeEnum.Radar,
  ChartTypeEnum.Gauge,
  ChartTypeEnum.GaugeSegment,
  ChartTypeEnum.Funnel,
  ChartTypeEnum.Heatmap,
  ChartTypeEnum.Boxplot,
  ChartTypeEnum.Histogram,
  ChartTypeEnum.TreeMap,
  ChartTypeEnum.Sunburst,
  ChartTypeEnum.CirclePacking,
  ChartTypeEnum.Sankey,
  ChartTypeEnum.HierarchySankey,
  ChartTypeEnum.RaceBar,
  ChartTypeEnum.RaceColumn,
  ChartTypeEnum.RaceLine,
  ChartTypeEnum.RaceScatter,
  ChartTypeEnum.RacePie,
  ChartTypeEnum.RaceDonut,
]

const REQUIRED_CHANNELS_BY_CHART_TYPE: Record<string, ChartRequiredChannels> = {
  [ChartTypeEnum.Scatter]: { dimensions: [], measures: ['xAxis', 'yAxis'] },
  [ChartTypeEnum.DualAxis]: { dimensions: [], measures: ['primaryYAxis', 'secondaryYAxis'] },
  [ChartTypeEnum.Heatmap]: { dimensions: ['xAxis', 'yAxis'], measures: ['color'] },
  [ChartTypeEnum.Sankey]: { dimensions: ['source', 'target'], measures: ['size'] },
  [ChartTypeEnum.HierarchySankey]: { dimensions: ['hierarchy'], measures: ['size'] },
  [ChartTypeEnum.Boxplot]: { dimensions: [], measures: ['value'] },
  [ChartTypeEnum.Histogram]: { dimensions: [], measures: ['value'] },
  [ChartTypeEnum.Pie]: { dimensions: [], measures: ['angle'] },
  [ChartTypeEnum.Donut]: { dimensions: [], measures: ['angle'] },
  [ChartTypeEnum.Rose]: { dimensions: [], measures: ['radius'] },
  [ChartTypeEnum.RoseParallel]: { dimensions: [], measures: ['radius'] },
  [ChartTypeEnum.Radar]: { dimensions: [], measures: ['radius'] },
  [ChartTypeEnum.Gauge]: { dimensions: [], measures: ['value'] },
  [ChartTypeEnum.GaugeSegment]: { dimensions: [], measures: ['value'] },
  [ChartTypeEnum.Funnel]: { dimensions: [], measures: ['size'] },
  [ChartTypeEnum.TreeMap]: { dimensions: ['hierarchy'], measures: ['size'] },
  [ChartTypeEnum.Sunburst]: { dimensions: ['hierarchy'], measures: ['size'] },
  [ChartTypeEnum.CirclePacking]: { dimensions: ['hierarchy'], measures: ['size'] },
  [ChartTypeEnum.RaceBar]: { dimensions: ['player'], measures: ['xAxis'] },
  [ChartTypeEnum.RaceColumn]: { dimensions: ['player'], measures: ['yAxis'] },
  [ChartTypeEnum.RaceLine]: { dimensions: ['player'], measures: ['yAxis'] },
  [ChartTypeEnum.RaceScatter]: { dimensions: ['player'], measures: ['xAxis', 'yAxis'] },
  [ChartTypeEnum.RacePie]: { dimensions: ['player'], measures: ['angle'] },
  [ChartTypeEnum.RaceDonut]: { dimensions: ['player'], measures: ['angle'] },
}

const PRE_AGGREGATED_BOXPLOT_CHANNELS = ['q1', 'q3', 'min', 'max', 'median'] as const
const PRE_BINNED_HISTOGRAM_CHANNELS = ['x0', 'x1', 'yAxis'] as const

const NON_NUMERIC_MEASURE_AGGREGATES = ['count', 'countDistinct', 'min', 'max'] as const

/** @description 静态获取所有支持的图表类型列表，无需创建 Yjs 文档。 */
export const getAvailableChartTypes = (): string[] => [...AVAILABLE_CHART_TYPES]

/** @description 静态获取指定图表类型的必填维度与指标编码通道。 */
export const getRequiredChannelsForChartType = (chartType: string): ChartRequiredChannels => {
  const required = REQUIRED_CHANNELS_BY_CHART_TYPE[chartType]
  if (!required) {
    return { dimensions: [], measures: [] }
  }
  return {
    dimensions: [...required.dimensions],
    measures: [...required.measures],
  }
}

/** @description 校验指定图表配置缺失的必填维度和指标通道。 */
export const getMissingRequiredChannels = (
  chartType: string,
  config: ChartChannelValidationInput,
): ChartRequiredChannels => {
  const required = getRequiredChannelsForChartType(chartType)
  const dimensionEncodings = new Set(
    (config.dimensions ?? []).map((item) => item.encoding).filter((encoding): encoding is string => Boolean(encoding)),
  )
  const measureEncodings = new Set(
    [...(config.measures ?? []), ...(config.calculations ?? [])]
      .map((item) => item.encoding)
      .filter((encoding): encoding is string => Boolean(encoding)),
  )
  const hasAlternateValueEncoding =
    (chartType === ChartTypeEnum.Boxplot &&
      PRE_AGGREGATED_BOXPLOT_CHANNELS.every((encoding) => measureEncodings.has(encoding))) ||
    (chartType === ChartTypeEnum.Histogram &&
      PRE_BINNED_HISTOGRAM_CHANNELS.every((encoding) => measureEncodings.has(encoding)))
  return {
    dimensions: required.dimensions.filter((encoding) => !dimensionEncodings.has(encoding)),
    measures: required.measures.filter(
      (encoding) => !measureEncodings.has(encoding) && !(encoding === 'value' && hasAlternateValueEncoding),
    ),
  }
}

/** @description 按字段数据类型返回合法的维度日期聚合与指标聚合函数列表。 */
export const getSupportedAggregatesForFieldType = (
  fieldType: VBIFieldType,
): {
  dimension: readonly (typeof VBI_DIMENSION_DATE_AGGREGATE_FUNCS)[number][]
  measure: readonly ((typeof VBI_MEASURE_SIMPLE_AGGREGATE_FUNCS)[number] | 'quantile')[]
} => {
  const isDate = fieldType === 'date' || fieldType === 'datetime' || fieldType === 'timestamp'
  return {
    dimension: isDate ? [...VBI_DIMENSION_DATE_AGGREGATE_FUNCS] : [],
    measure:
      fieldType === 'number'
        ? [...VBI_MEASURE_SIMPLE_AGGREGATE_FUNCS, 'quantile']
        : [...NON_NUMERIC_MEASURE_AGGREGATES],
  }
}
