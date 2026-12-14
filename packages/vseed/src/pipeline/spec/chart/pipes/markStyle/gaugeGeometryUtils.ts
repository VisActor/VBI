import type { ISpec } from '@visactor/vchart'
import { GAUGE_SEGMENT_CATEGORY } from 'src/pipeline/utils'
import type { Datum, GaugeConfig } from 'src/types'

export interface GaugeSeriesLike {
  userId?: string
  type?: string
  getViewData?: () => { latestData?: Datum[] } | undefined
}

export interface GaugeDataSetLike {
  getDataView?: (name: string) => { latestData?: Datum[] } | undefined
}

export interface GaugeVChartLike {
  getChart?: () => { getAllSeries?: () => GaugeSeriesLike[] } | undefined
  getDataSet?: () => GaugeDataSetLike | undefined
}

export interface GaugeMarkContext {
  getCenter: () => { x: number; y: number }
  getLayoutRadius: () => number
  vchart?: GaugeVChartLike
}

const isRealValueRows = (rows: unknown): rows is Datum[] =>
  Array.isArray(rows) && rows.length > 0 && rows[0]?.[GAUGE_SEGMENT_CATEGORY] == null

export const getGaugeSeriesRows = (
  ctx: GaugeMarkContext | undefined,
  fallbackRows: Datum[],
  dataId?: string,
): Datum[] => {
  if (dataId) {
    const dataViewRows = ctx?.vchart?.getDataSet?.()?.getDataView?.(dataId)?.latestData
    if (isRealValueRows(dataViewRows)) {
      return dataViewRows
    }
  }
  const allSeries = ctx?.vchart?.getChart?.()?.getAllSeries?.() ?? []
  for (const series of allSeries) {
    const rows = series.getViewData?.()?.latestData
    if (isRealValueRows(rows)) {
      return rows
    }
  }
  return fallbackRows
}

export const degreeToRadian = (degree: number) => (degree / 180) * Math.PI

export const getGaugeGeometry = (config: GaugeConfig) => ({
  outerRadius: config.outerRadius ?? 0.8,
  innerRadius: config.innerRadius ?? 0.6,
  startAngle: config.startAngle ?? -180,
  endAngle: config.endAngle ?? 0,
})

export const isSemiCircleGauge = (startAngle: number, endAngle: number) =>
  startAngle >= -180 && endAngle <= 0 && endAngle > startAngle

export const getInnerTrackWidth = (ctx?: GaugeMarkContext) => (ctx ? Math.min(18, ctx.getLayoutRadius() * 0.14) : 18)

export const estimateTextWidth = (text: string, fontSize: number): number => {
  let units = 0
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if (code > 0x2e7f) {
      units += 1
    } else if (",.:; '".includes(text[i])) {
      units += 0.35
    } else {
      units += 0.62
    }
  }
  return units * fontSize
}

export const getGaugeTickLabelFontSize = (baseFontSize: number, ctx?: GaugeMarkContext): number =>
  ctx ? Math.min(baseFontSize, Math.max(9, Math.round(ctx.getLayoutRadius() * 0.085))) : baseFontSize

export const isCompactGaugeTickLayout = (
  innerRadius: number,
  maxTickLabel: string,
  baseFontSize: number,
  ctx?: GaugeMarkContext,
): boolean => {
  if (!ctx) return false
  const labelRadius = Math.max(0, ctx.getLayoutRadius() * innerRadius - getInnerTrackWidth(ctx) - 4)
  const fontSize = getGaugeTickLabelFontSize(baseFontSize, ctx)
  const maxLabelWidth = estimateTextWidth(maxTickLabel, fontSize)
  const midClearWidth = 2 * (Math.SQRT1_2 * labelRadius - maxLabelWidth)
  return labelRadius < 64 || midClearWidth < Math.max(56, labelRadius * 0.72)
}

export const getValueAngleDegree = (
  value: number,
  min: number,
  max: number,
  startAngle: number,
  endAngle: number,
): number => {
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)))
  return startAngle + ratio * (endAngle - startAngle)
}

export const getValueAngleRadian = (
  value: number,
  min: number,
  max: number,
  startAngle: number,
  endAngle: number,
): number => degreeToRadian(getValueAngleDegree(value, min, max, startAngle, endAngle))

export const getGaugePoint = (
  angleRad: number,
  radiusRatio: number,
  offsetRadius: number,
  ctx?: GaugeMarkContext,
): [number, number] => {
  if (!ctx) return [0, 0]
  const center = ctx.getCenter()
  const radius = Math.max(0, radiusRatio * ctx.getLayoutRadius() + offsetRadius)
  return [center.x + radius * Math.cos(angleRad), center.y + radius * Math.sin(angleRad)]
}

export const getRadialTextAlign = (dx: number): 'start' | 'center' | 'end' => {
  if (Math.abs(dx) <= 1e-6) return 'center'
  return dx > 0 ? 'start' : 'end'
}

export const getRadialTextBaseline = (dx: number, dy: number): 'top' | 'middle' | 'bottom' => {
  if (Math.abs(dy) <= 1e-6) return 'middle'
  if (dy > 0 && dy > Math.abs(dx)) return 'top'
  if (dy < 0 && Math.abs(dy) > Math.abs(dx)) return 'bottom'
  return 'middle'
}

export const appendExtensionMarks = (spec: Partial<ISpec>, marks: Record<string, unknown>[]): Partial<ISpec> => {
  const specRecord = spec as unknown as Record<string, unknown>
  // CommonChart attaches polar extensionMarks to its polar series so ctx provides getCenter() & getLayoutRadius().
  if (specRecord.type === 'common' && Array.isArray(specRecord.series) && specRecord.series.length > 0) {
    const seriesList = [...(specRecord.series as Record<string, unknown>[])]
    const firstSeries = seriesList[0]
    const existing = (firstSeries.extensionMark as Record<string, unknown>[] | undefined) ?? []
    seriesList[0] = {
      ...firstSeries,
      extensionMark: [...existing, ...marks],
    }
    return {
      ...specRecord,
      series: seriesList,
    } as unknown as Partial<ISpec>
  }

  const existing = (specRecord.extensionMark as Record<string, unknown>[] | undefined) ?? []
  return {
    ...specRecord,
    extensionMark: [...existing, ...marks],
  } as unknown as Partial<ISpec>
}
