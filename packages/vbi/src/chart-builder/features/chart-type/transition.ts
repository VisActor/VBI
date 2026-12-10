import { ChartTypeEnum } from '@visactor/vseed'
import {
  getRecommendedDimensionEncodingsForChartType,
  getSupportedDimensionEncodingsForChartType,
  type SupportedDimensionEncoding,
} from './dimension-encoding'
import {
  getRecommendedMeasureEncodingsForChartType,
  getSupportedMeasureEncodingsForChartType,
  type SupportedMeasureEncoding,
} from './measure-encoding'

export interface EncodingTransitionItem<TEncoding extends string = string> {
  id: string
  encoding?: TEncoding
}

export interface EncodingPreferenceRecord {
  chartType: string
  encoding: string
  appliedEncoding: string
}

export type EncodingPreferenceMap = Map<string, EncodingPreferenceRecord>

const TABULAR_CHARTS = new Set<string>([ChartTypeEnum.Table, ChartTypeEnum.PivotTable])

const VERTICAL_CARTESIAN_CHARTS = new Set<string>([
  ChartTypeEnum.Column,
  ChartTypeEnum.ColumnParallel,
  ChartTypeEnum.ColumnPercent,
  ChartTypeEnum.Line,
  ChartTypeEnum.Area,
  ChartTypeEnum.AreaPercent,
  ChartTypeEnum.DualAxis,
  ChartTypeEnum.RaceColumn,
  ChartTypeEnum.RaceLine,
])

const HORIZONTAL_CARTESIAN_CHARTS = new Set<string>([
  ChartTypeEnum.Bar,
  ChartTypeEnum.BarParallel,
  ChartTypeEnum.BarPercent,
  ChartTypeEnum.RaceBar,
])

const REQUIRED_DIMENSION_CHANNELS: Record<string, readonly SupportedDimensionEncoding[]> = {
  [ChartTypeEnum.Column]: ['xAxis'],
  [ChartTypeEnum.ColumnParallel]: ['xAxis'],
  [ChartTypeEnum.ColumnPercent]: ['xAxis'],
  [ChartTypeEnum.Line]: ['xAxis'],
  [ChartTypeEnum.Area]: ['xAxis'],
  [ChartTypeEnum.AreaPercent]: ['xAxis'],
  [ChartTypeEnum.DualAxis]: ['xAxis'],
  [ChartTypeEnum.Boxplot]: ['xAxis'],
  [ChartTypeEnum.Bar]: ['yAxis'],
  [ChartTypeEnum.BarParallel]: ['yAxis'],
  [ChartTypeEnum.BarPercent]: ['yAxis'],
  [ChartTypeEnum.Rose]: ['angle'],
  [ChartTypeEnum.RoseParallel]: ['angle'],
  [ChartTypeEnum.Radar]: ['angle'],
  [ChartTypeEnum.Heatmap]: ['xAxis', 'yAxis'],
  [ChartTypeEnum.Sankey]: ['source', 'target'],
  [ChartTypeEnum.TreeMap]: ['hierarchy'],
  [ChartTypeEnum.Sunburst]: ['hierarchy'],
  [ChartTypeEnum.CirclePacking]: ['hierarchy'],
  [ChartTypeEnum.HierarchySankey]: ['hierarchy'],
  [ChartTypeEnum.RaceBar]: ['player', 'yAxis'],
  [ChartTypeEnum.RaceColumn]: ['player', 'xAxis'],
  [ChartTypeEnum.RaceLine]: ['player'],
  [ChartTypeEnum.RaceScatter]: ['player'],
  [ChartTypeEnum.RacePie]: ['player'],
  [ChartTypeEnum.RaceDonut]: ['player'],
}

const REQUIRED_MEASURE_CHANNELS: Record<string, readonly SupportedMeasureEncoding[]> = {
  [ChartTypeEnum.Column]: ['yAxis'],
  [ChartTypeEnum.ColumnParallel]: ['yAxis'],
  [ChartTypeEnum.ColumnPercent]: ['yAxis'],
  [ChartTypeEnum.Line]: ['yAxis'],
  [ChartTypeEnum.Area]: ['yAxis'],
  [ChartTypeEnum.AreaPercent]: ['yAxis'],
  [ChartTypeEnum.RaceColumn]: ['yAxis'],
  [ChartTypeEnum.RaceLine]: ['yAxis'],
  [ChartTypeEnum.Bar]: ['xAxis'],
  [ChartTypeEnum.BarParallel]: ['xAxis'],
  [ChartTypeEnum.BarPercent]: ['xAxis'],
  [ChartTypeEnum.RaceBar]: ['xAxis'],
  [ChartTypeEnum.DualAxis]: ['primaryYAxis', 'secondaryYAxis'],
  [ChartTypeEnum.Scatter]: ['xAxis', 'yAxis'],
  [ChartTypeEnum.RaceScatter]: ['xAxis', 'yAxis'],
  [ChartTypeEnum.Pie]: ['angle'],
  [ChartTypeEnum.Donut]: ['angle'],
  [ChartTypeEnum.RacePie]: ['angle'],
  [ChartTypeEnum.RaceDonut]: ['angle'],
  [ChartTypeEnum.Rose]: ['radius'],
  [ChartTypeEnum.RoseParallel]: ['radius'],
  [ChartTypeEnum.Radar]: ['radius'],
  [ChartTypeEnum.Funnel]: ['size'],
  [ChartTypeEnum.TreeMap]: ['size'],
  [ChartTypeEnum.Sunburst]: ['size'],
  [ChartTypeEnum.CirclePacking]: ['size'],
  [ChartTypeEnum.Sankey]: ['size'],
  [ChartTypeEnum.HierarchySankey]: ['size'],
  [ChartTypeEnum.Heatmap]: ['color'],
  [ChartTypeEnum.Boxplot]: ['value'],
  [ChartTypeEnum.Histogram]: ['value'],
}

const isAxisSwapTransition = (fromChartType: string, toChartType: string): boolean =>
  (VERTICAL_CARTESIAN_CHARTS.has(fromChartType) && HORIZONTAL_CARTESIAN_CHARTS.has(toChartType)) ||
  (HORIZONTAL_CARTESIAN_CHARTS.has(fromChartType) && VERTICAL_CARTESIAN_CHARTS.has(toChartType))

const isHomonymBlocked = (
  role: 'dimension' | 'measure',
  fromChartType: string,
  toChartType: string,
  encoding: string,
): boolean => {
  if (fromChartType === toChartType) return false
  const fromTabular = TABULAR_CHARTS.has(fromChartType)
  const toTabular = TABULAR_CHARTS.has(toChartType)
  if (!fromTabular && !toTabular) return false
  if (role === 'dimension') {
    return encoding === 'column' || encoding === 'row'
  }
  return encoding === 'column' || encoding === 'detail'
}

const mapCandidateDimensionEncoding = (
  fromChartType: string,
  toChartType: string,
  encoding: SupportedDimensionEncoding,
  supportedSet: ReadonlySet<SupportedDimensionEncoding>,
): SupportedDimensionEncoding | undefined => {
  if (isAxisSwapTransition(fromChartType, toChartType)) {
    if (encoding === 'xAxis' && supportedSet.has('yAxis')) return 'yAxis'
    if (encoding === 'yAxis' && supportedSet.has('xAxis')) return 'xAxis'
  }
  if (isHomonymBlocked('dimension', fromChartType, toChartType, encoding)) {
    return undefined
  }
  if (supportedSet.has(encoding)) {
    return encoding
  }
  return undefined
}

const mapCandidateMeasureEncoding = (
  fromChartType: string,
  toChartType: string,
  encoding: SupportedMeasureEncoding,
  supportedSet: ReadonlySet<SupportedMeasureEncoding>,
  recommended: SupportedMeasureEncoding,
): SupportedMeasureEncoding | undefined => {
  if (isAxisSwapTransition(fromChartType, toChartType)) {
    if (encoding === 'yAxis' && supportedSet.has('xAxis')) return 'xAxis'
    if (encoding === 'xAxis' && supportedSet.has('yAxis')) return 'yAxis'
    if ((encoding === 'primaryYAxis' || encoding === 'secondaryYAxis') && supportedSet.has('xAxis')) {
      return 'xAxis'
    }
  }
  if (
    fromChartType === ChartTypeEnum.DualAxis &&
    (encoding === 'primaryYAxis' || encoding === 'secondaryYAxis') &&
    supportedSet.has('yAxis')
  ) {
    return 'yAxis'
  }
  if (toChartType === ChartTypeEnum.DualAxis && (encoding === 'yAxis' || encoding === 'xAxis')) {
    return recommended
  }
  if (isHomonymBlocked('measure', fromChartType, toChartType, encoding)) {
    return undefined
  }
  if (supportedSet.has(encoding)) {
    return encoding
  }
  return undefined
}

const ensureRequiredChannels = <TEncoding extends string>(
  assigned: TEncoding[],
  required: readonly TEncoding[],
): TEncoding[] => {
  if (assigned.length === 0 || required.length === 0) return assigned
  const result = [...assigned]
  const lockedIndices = new Set<number>()

  for (const channel of required) {
    const existingIndex = result.findIndex((encoding, idx) => encoding === channel && !lockedIndices.has(idx))
    if (existingIndex !== -1) {
      lockedIndices.add(existingIndex)
      continue
    }
    const candidateIndex = result.findIndex((_, idx) => !lockedIndices.has(idx))
    if (candidateIndex === -1) break
    result[candidateIndex] = channel
    lockedIndices.add(candidateIndex)
  }

  return result
}

const resolveWithPreference = <TEncoding extends string>(
  role: 'dimension' | 'measure',
  item: EncodingTransitionItem<TEncoding>,
  fromChartType: string,
  toChartType: string,
  supportedSet: ReadonlySet<TEncoding>,
  preferences?: EncodingPreferenceMap,
): { restored?: TEncoding; key: string } => {
  const key = `${role}:${item.id}`
  if (!preferences) return { key }
  const pref = preferences.get(key)
  if (!pref) return { key }
  if (item.encoding !== pref.appliedEncoding) {
    preferences.delete(key)
    return { key }
  }
  const candidate = pref.encoding as TEncoding
  if (
    supportedSet.has(candidate) &&
    !isHomonymBlocked(role, pref.chartType, toChartType, candidate) &&
    !isAxisSwapTransition(pref.chartType, toChartType)
  ) {
    return { restored: candidate, key }
  }
  return { key }
}

const updatePreferences = <TEncoding extends string>(
  role: 'dimension' | 'measure',
  items: readonly EncodingTransitionItem<TEncoding>[],
  nextEncodings: readonly TEncoding[],
  fromChartType: string,
  preferences?: EncodingPreferenceMap,
): void => {
  if (!preferences) return
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]
    const nextEncoding = nextEncodings[i]
    const key = `${role}:${item.id}`
    const existing = preferences.get(key)
    if (existing && existing.encoding === nextEncoding) {
      preferences.delete(key)
      continue
    }
    if (existing) {
      preferences.set(key, { ...existing, appliedEncoding: nextEncoding })
      continue
    }
    if (item.encoding && item.encoding !== nextEncoding) {
      preferences.set(key, {
        chartType: fromChartType,
        encoding: item.encoding,
        appliedEncoding: nextEncoding,
      })
    }
  }
}

/** @description 计算切换图表类型时的维度编码迁移结果，保兼容并补齐必填通道。 */
export const transitionDimensionEncodings = (
  fromChartType: string,
  toChartType: string,
  items: readonly EncodingTransitionItem<SupportedDimensionEncoding>[],
  preferences?: EncodingPreferenceMap,
): SupportedDimensionEncoding[] => {
  const supported = getSupportedDimensionEncodingsForChartType(toChartType)
  const supportedSet = new Set(supported)
  const recommended = getRecommendedDimensionEncodingsForChartType(toChartType, items.length)

  const initial = items.map((item, index) => {
    const { restored } = resolveWithPreference('dimension', item, fromChartType, toChartType, supportedSet, preferences)
    if (restored) return restored
    if (item.encoding) {
      const mapped = mapCandidateDimensionEncoding(fromChartType, toChartType, item.encoding, supportedSet)
      if (mapped) return mapped
    }
    return recommended[index]
  })

  const required = REQUIRED_DIMENSION_CHANNELS[toChartType] ?? []
  const finalEncodings = ensureRequiredChannels(initial, required)
  updatePreferences('dimension', items, finalEncodings, fromChartType, preferences)
  return finalEncodings
}

/** @description 计算切换图表类型时的指标编码迁移结果，保兼容、支持柱条轴互换并补齐必填通道。 */
export const transitionMeasureEncodings = (
  fromChartType: string,
  toChartType: string,
  items: readonly EncodingTransitionItem<SupportedMeasureEncoding>[],
  preferences?: EncodingPreferenceMap,
): SupportedMeasureEncoding[] => {
  const supported = getSupportedMeasureEncodingsForChartType(toChartType)
  const supportedSet = new Set(supported)
  const recommended = getRecommendedMeasureEncodingsForChartType(toChartType, items.length)

  const initial = items.map((item, index) => {
    const { restored } = resolveWithPreference('measure', item, fromChartType, toChartType, supportedSet, preferences)
    if (restored) return restored
    if (item.encoding) {
      const mapped = mapCandidateMeasureEncoding(
        fromChartType,
        toChartType,
        item.encoding,
        supportedSet,
        recommended[index],
      )
      if (mapped) return mapped
    }
    return recommended[index]
  })

  const required = REQUIRED_MEASURE_CHANNELS[toChartType] ?? []
  const finalEncodings = ensureRequiredChannels(initial, required)
  updatePreferences('measure', items, finalEncodings, fromChartType, preferences)
  return finalEncodings
}
