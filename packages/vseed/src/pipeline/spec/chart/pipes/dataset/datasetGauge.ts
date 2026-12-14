import type { ISpec } from '@visactor/vchart'
import { ORIGINAL_DATA } from 'src/dataReshape'
import { isPivotChart } from 'src/pipeline/utils'
import type { AdvancedVSeed, Datum, GaugeConfig, GaugeSegmentConfig, VChartSpecPipe } from 'src/types'

export type GaugeRange = { min: number; max: number; value: number; total: number }
export type GaugeRangeResolver = (advancedVSeed: AdvancedVSeed) => GaugeRange

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

const niceCeil = (value: number): number => {
  if (value > 0 && value <= 1) {
    return 1
  }
  if (value >= 0 && value <= 100) {
    return 100
  }
  if (value <= 0) {
    return 100
  }
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  return Math.ceil((value * 1.2) / magnitude) * magnitude
}

const niceFloor = (value: number): number => {
  if (value === 0) return 0
  const abs = Math.abs(value)
  const magnitude = Math.pow(10, Math.floor(Math.log10(abs)))
  if (value < 0) {
    return -Math.ceil((abs * 1.1) / magnitude) * magnitude
  }
  return Math.floor(value / magnitude) * magnitude
}

export const hasExplicitGaugeSegments = (advancedVSeed: AdvancedVSeed): boolean => {
  const config = advancedVSeed.config?.[advancedVSeed.chartType] as GaugeSegmentConfig | undefined
  return Boolean(config?.segments && config.segments.length > 0)
}

const resolveGaugeRangeByMode = (advancedVSeed: AdvancedVSeed, cumulativeSegments: boolean): GaugeRange => {
  const { chartType, dataset = [], datasetReshapeInfo, encoding } = advancedVSeed
  const config = advancedVSeed.config?.[chartType] as (GaugeConfig | GaugeSegmentConfig) | undefined
  const foldInfo = datasetReshapeInfo[0]?.foldInfo
  const rows = dataset as Datum[]
  const pivotFields = [...(encoding?.row ?? []), ...(encoding?.column ?? [])]
  const isPivotMatrix = pivotFields.length > 0

  let valueCount = 0
  let firstValue = 0
  let sumValues = 0
  let positiveSum = 0
  let rawDataMin = Infinity
  let rawDataMax = -Infinity
  let rawEncodedMin = Infinity
  let rawEncodedMax = -Infinity
  const minField = encoding?.min?.[0]
  const maxField = encoding?.max?.[0]
  const cellPositiveTotals = new Map<string, { sum: number; count: number }>()

  for (const row of rows) {
    const val = toFiniteNumber(row?.[foldInfo?.measureValue])
    if (val !== undefined) {
      if (valueCount === 0) firstValue = val
      valueCount += 1
      sumValues += val
      if (val > 0) positiveSum += val
      if (val < rawDataMin) rawDataMin = val
      if (val > rawDataMax) rawDataMax = val
      if (isPivotMatrix) {
        const key = pivotFields.map((field) => String(row?.[field] ?? '')).join('\u0000')
        const cell = cellPositiveTotals.get(key) ?? { sum: 0, count: 0 }
        cell.sum += Math.max(0, val)
        cell.count += 1
        cellPositiveTotals.set(key, cell)
      }
    }
    const originalRow = row?.[ORIGINAL_DATA] as Datum | undefined
    if (minField) {
      const eMin = toFiniteNumber(row?.[minField] ?? originalRow?.[minField])
      if (eMin !== undefined && eMin < rawEncodedMin) rawEncodedMin = eMin
    }
    if (maxField) {
      const eMax = toFiniteNumber(row?.[maxField] ?? originalRow?.[maxField])
      if (eMax !== undefined && eMax > rawEncodedMax) rawEncodedMax = eMax
    }
  }

  const value = valueCount > 0 ? firstValue : 0
  const total = valueCount > 1 ? sumValues : value
  const dataMin = valueCount > 0 ? rawDataMin : 0
  const dataMax = valueCount > 0 ? rawDataMax : 0
  const encodedMin = rawEncodedMin < Infinity ? rawEncodedMin : undefined
  const encodedMax = rawEncodedMax > -Infinity ? rawEncodedMax : undefined

  const segments = (config as GaugeSegmentConfig | undefined)?.segments
  const hasExplicitSegs = Boolean(segments && segments.length > 0)
  const isDataDrivenSegment = cumulativeSegments && !hasExplicitSegs
  const nice = config?.axis?.nice !== false
  const zero = config?.axis?.zero !== false

  const explicitMin = toFiniteNumber(config?.min) ?? encodedMin
  const boundMin = isDataDrivenSegment && valueCount > 1 ? 0 : dataMin
  const autoMin = zero
    ? boundMin < 0
      ? nice
        ? niceFloor(boundMin)
        : boundMin
      : 0
    : nice
      ? niceFloor(boundMin)
      : boundMin
  const min = explicitMin ?? autoMin

  let segmentMax: number | undefined
  if (hasExplicitSegs) {
    segmentMax = dataMax
    for (const item of segments!) {
      if (item.value > segmentMax) segmentMax = item.value
    }
  }

  let boundMax = dataMax
  if (isDataDrivenSegment && !isPivotMatrix && valueCount > 1) {
    boundMax = positiveSum > 0 ? positiveSum : dataMax
  } else if (isDataDrivenSegment && isPivotMatrix) {
    let hasMultiRowCell = false
    let maxCellSum = 0
    for (const cell of cellPositiveTotals.values()) {
      if (cell.count > 1) hasMultiRowCell = true
      if (cell.sum > maxCellSum) maxCellSum = cell.sum
    }
    if (hasMultiRowCell) {
      boundMax = maxCellSum > 0 ? maxCellSum : dataMax
    }
  }

  const explicitMax = toFiniteNumber(config?.max) ?? encodedMax ?? segmentMax
  const autoMax = nice ? niceCeil(boundMax) : boundMax
  const rawMax = explicitMax ?? autoMax
  const max = rawMax > min ? rawMax : min + 100

  return { min, max, value, total }
}

export const resolveGaugeRange: GaugeRangeResolver = (advancedVSeed) => resolveGaugeRangeByMode(advancedVSeed, false)

export const resolveGaugeSegmentRange: GaugeRangeResolver = (advancedVSeed) =>
  resolveGaugeRangeByMode(advancedVSeed, true)

export const datasetGauge: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { analysis, datasetReshapeInfo, dataset = [] } = advancedVSeed
  const { id, unfoldInfo } = datasetReshapeInfo[0]
  const colorId = unfoldInfo.encodingColorId
  const orderMapping = analysis?.orderMapping || {}
  const fields: Record<string, object> = {}

  if (colorId) {
    const order = orderMapping[colorId]
    fields[colorId] = order
      ? {
          sortIndex: 0,
          domain: order,
          lockStatisticsByDomain: true,
        }
      : {
          sortIndex: 0,
        }
  }

  const pivot = isPivotChart(vseed)

  return {
    ...spec,
    data: {
      id,
      values: pivot ? undefined : dataset,
      ...(Object.keys(fields).length > 0 ? { fields } : {}),
    },
  } as ISpec
}
