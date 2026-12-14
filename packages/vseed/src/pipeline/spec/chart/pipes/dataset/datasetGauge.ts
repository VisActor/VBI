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

  const values: number[] = []
  const encodedMins: number[] = []
  const encodedMaxs: number[] = []
  const minField = encoding?.min?.[0]
  const maxField = encoding?.max?.[0]
  const cellPositiveTotals = new Map<string, { sum: number; count: number }>()

  for (const row of rows) {
    const val = toFiniteNumber(row?.[foldInfo?.measureValue])
    if (val !== undefined) {
      values.push(val)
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
      if (eMin !== undefined) encodedMins.push(eMin)
    }
    if (maxField) {
      const eMax = toFiniteNumber(row?.[maxField] ?? originalRow?.[maxField])
      if (eMax !== undefined) encodedMaxs.push(eMax)
    }
  }

  const value = values[0] ?? 0
  const total = values.length > 1 ? values.reduce((acc, item) => acc + item, 0) : value
  const dataMin = values.length > 0 ? Math.min(...values) : 0
  const dataMax = values.length > 0 ? Math.max(...values) : 0
  const encodedMin = encodedMins.length > 0 ? Math.min(...encodedMins) : undefined
  const encodedMax = encodedMaxs.length > 0 ? Math.max(...encodedMaxs) : undefined

  const segments = (config as GaugeSegmentConfig | undefined)?.segments
  const hasExplicitSegs = Boolean(segments && segments.length > 0)
  const isDataDrivenSegment = cumulativeSegments && !hasExplicitSegs
  const nice = config?.axis?.nice !== false
  const zero = config?.axis?.zero !== false

  const explicitMin = toFiniteNumber(config?.min) ?? encodedMin
  const boundMin = isDataDrivenSegment && values.length > 1 ? 0 : dataMin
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

  const segmentMax = hasExplicitSegs ? Math.max(...segments!.map((item) => item.value), dataMax) : undefined

  let boundMax = dataMax
  if (isDataDrivenSegment && !isPivotMatrix && values.length > 1) {
    const positiveSum = values.reduce((acc, item) => acc + Math.max(0, item), 0)
    boundMax = positiveSum > 0 ? positiveSum : dataMax
  } else if (isDataDrivenSegment && isPivotMatrix) {
    const cells = Array.from(cellPositiveTotals.values())
    if (cells.some((cell) => cell.count > 1)) {
      const maxCellSum = Math.max(...cells.map((cell) => cell.sum))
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
