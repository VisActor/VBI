import type { IIndicatorSpec, ISpec } from '@visactor/vchart'
import { intl } from 'src/i18n'
import { createFormatterByMeasure, findMeasureById } from 'src/pipeline/utils'
import type { AdvancedVSeed, Datum, GaugeConfig, Measure, Measures, VChartSpecPipe, VSeed } from 'src/types'
import { isLinearColor } from '../color/colorAdapter'
import { GAUGE_SERIES_ID } from '../init/gauge'
import { getGaugeGeometry, isSemiCircleGauge } from '../markStyle/gaugeGeometryUtils'
import { GAUGE_SEGMENT_CATEGORY } from '../markStyle/gaugeSegmentArc'

interface PivotGaugeMarkContext {
  getCenter: () => { x: number; y: number }
  getLayoutRadius: () => number
  vchart?: {
    getChart?: () => {
      getAllSeries?: () => Array<{
        userId?: string
        type?: string
        getViewData?: () => { latestData?: Datum[] } | undefined
      }>
    }
  }
}

const createGaugeTextFormatters = (advancedVSeed: AdvancedVSeed, vseed: VSeed) => {
  const { datasetReshapeInfo, measures = [] } = advancedVSeed
  const { foldInfo, unfoldInfo } = datasetReshapeInfo[0]
  const linearColorActive = isLinearColor(advancedVSeed, vseed)
  const totalLabel = intl.i18n`总计`

  const formatDatumValue = (datum?: Datum) => {
    const rawValue = datum?.[foldInfo.measureValue]
    if (rawValue == null) return ''
    const measureId = String(datum?.[foldInfo.measureId] ?? Object.keys(foldInfo.foldMap)[0])
    const measure = findMeasureById(measures as Measures, measureId) ?? (measures[0] as Measure)
    return createFormatterByMeasure(measure)(rawValue as number | string)
  }

  const formatTotalValue = (rows: Datum[]) => {
    let sum = 0
    let count = 0
    for (const row of rows) {
      const raw = row?.[foldInfo.measureValue]
      const numeric = typeof raw === 'number' ? raw : Number(raw)
      if (Number.isFinite(numeric)) {
        sum += numeric
        count += 1
      }
    }
    if (count === 0) return ''
    const firstMeasureId = Object.keys(foldInfo.foldMap)[0]
    const measure =
      (firstMeasureId ? findMeasureById(measures as Measures, firstMeasureId) : undefined) ?? (measures[0] as Measure)
    return createFormatterByMeasure(measure)(sum)
  }

  const formatDatumSubTitle = (datum?: Datum) => {
    const measureId = String(datum?.[foldInfo.measureId] ?? Object.keys(foldInfo.foldMap)[0])
    const measure = findMeasureById(measures as Measures, measureId) ?? (measures[0] as Measure)
    if (linearColorActive) {
      const detailValue = datum?.[unfoldInfo.encodingDetail]
      if (detailValue != null && detailValue !== '' && String(detailValue) !== measureId) {
        return String(detailValue)
      }
      return measure?.alias ?? ''
    }
    const colorId = String(datum?.[unfoldInfo.encodingColorId] ?? '')
    return unfoldInfo.colorIdMap[colorId]?.alias ?? measure?.alias ?? ''
  }

  const formatRowsTitle = (rows: Datum[]) => (rows.length > 1 ? formatTotalValue(rows) : formatDatumValue(rows[0]))
  const formatRowsSubTitle = (rows: Datum[]) => (rows.length > 1 ? totalLabel : formatDatumSubTitle(rows[0]))

  return {
    formatDatumValue,
    formatDatumSubTitle,
    formatRowsTitle,
    formatRowsSubTitle,
  }
}

export const gaugeIndicator: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { chartType, dataset = [] } = advancedVSeed
  const config = advancedVSeed.config[chartType] as GaugeConfig | undefined
  const text = config?.centerText

  if (text?.enable === false) {
    return spec
  }

  const hasExplicitText = text?.titleText != null || text?.subTitleText != null
  if (!hasExplicitText && dataset.length === 0) {
    return spec
  }

  const rows = dataset as Datum[]
  const { formatDatumValue, formatDatumSubTitle, formatRowsTitle, formatRowsSubTitle } = createGaugeTextFormatters(
    advancedVSeed,
    vseed,
  )
  const { innerRadius, startAngle, endAngle } = getGaugeGeometry(config ?? {})
  const semiCircle = isSemiCircleGauge(startAngle, endAngle)
  const defaultTitle = text?.titleText != null ? String(text.titleText) : formatRowsTitle(rows)
  const defaultSubTitle = text?.subTitleText != null ? String(text.subTitleText) : formatRowsSubTitle(rows)

  const resolveActiveDatum = (datum?: Datum) => (datum && datum[GAUGE_SEGMENT_CATEGORY] == null ? datum : undefined)

  const resolvedDefaultFontSize = text?.titleFontSize ?? (defaultTitle.length > 5 ? 24 : 32)
  const subTitleFontSize = text?.subTitleFontSize ?? 12
  const gap = text?.gap ?? 6
  // VChart indicator computes offsetY as a fraction of layoutRadius = min(W/2, H/2).
  // For a semi-circle gauge with centerY: '72%', 0.72 * H - 0.50 * H = 0.22 * H = 44% of H/2.
  // Shifting title & content up by half their combined height aligns the value baseline
  // with the semi-circle's bottom edge across container heights.
  const semiCircleDy = semiCircle ? -Math.round((subTitleFontSize + gap + resolvedDefaultFontSize) / 2) : 0

  const indicator: IIndicatorSpec = {
    visible: true,
    fixed: true,
    trigger: 'hover',
    offsetY: semiCircle ? '44%' : 0,
    limitRatio: innerRadius * 0.82,
    gap,
    title: {
      visible: true,
      autoLimit: true,
      style: {
        text: (datum?: Datum) => {
          if (text?.subTitleText != null) return String(text.subTitleText)
          const active = resolveActiveDatum(datum)
          return active ? formatDatumSubTitle(active) : defaultSubTitle
        },
        fill: text?.subTitleColor as string | undefined,
        fillOpacity: text?.subTitleOpacity ?? 0.8,
        fontFamily: config?.fontFamily as string | undefined,
        fontSize: subTitleFontSize,
        ...(semiCircleDy ? { dy: semiCircleDy } : {}),
      },
    },
    content: {
      visible: true,
      autoLimit: true,
      autoFit: false,
      style: {
        text: (datum?: Datum) => {
          if (text?.titleText != null) return String(text.titleText)
          const active = resolveActiveDatum(datum)
          return active ? formatDatumValue(active) : defaultTitle
        },
        fill: text?.titleColor as string | undefined,
        fontFamily: config?.fontFamily as string | undefined,
        fontWeight: (text?.titleFontWeight ?? 500) as number,
        fontSize: resolvedDefaultFontSize,
        ...(semiCircleDy ? { dy: semiCircleDy } : {}),
      },
    },
  }

  return {
    ...spec,
    indicator,
  } as ISpec
}

export const gaugeSegmentIndicator: VChartSpecPipe = gaugeIndicator

const getPivotCellRows = (ctx: PivotGaugeMarkContext | undefined, fallbackRows: Datum[]): Datum[] => {
  const allSeries = ctx?.vchart?.getChart?.()?.getAllSeries?.() ?? []
  const mainSeries = allSeries.find((s) => s.userId === GAUGE_SERIES_ID || s.type === 'circularProgress')
  const mainRows = mainSeries?.getViewData?.()?.latestData
  if (Array.isArray(mainRows) && mainRows.length > 0 && mainRows[0]?.[GAUGE_SEGMENT_CATEGORY] == null) {
    return mainRows
  }
  const pointerRows = allSeries[0]?.getViewData?.()?.latestData
  return Array.isArray(pointerRows) ? pointerRows : fallbackRows
}

/**
 * Pivot cells share one chartSpec template while VTable injects per-cell records into vchart.
 * Because VChart's indicator text callback receives (null, undefined) without cell context,
 * pivot cells use a stateless read-only extensionMark to render each cell's formatted value.
 */
export const pivotGaugeIndicator: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { chartType, dataset = [] } = advancedVSeed
  const config = advancedVSeed.config[chartType] as GaugeConfig | undefined
  const text = config?.centerText

  if (text?.enable === false) {
    return spec
  }

  const hasExplicitText = text?.titleText != null || text?.subTitleText != null
  if (!hasExplicitText && dataset.length === 0) {
    return spec
  }

  const fallbackRows = dataset as Datum[]
  const { formatRowsTitle, formatRowsSubTitle } = createGaugeTextFormatters(advancedVSeed, vseed)
  const { innerRadius, startAngle, endAngle } = getGaugeGeometry(config ?? {})
  const semiCircle = isSemiCircleGauge(startAngle, endAngle)
  const gap = text?.gap ?? 6
  const existing =
    ((spec as unknown as Record<string, unknown>).extensionMark as Record<string, unknown>[] | undefined) ?? []

  const resolveFontSize = (ctx?: PivotGaugeMarkContext) => {
    if (text?.titleFontSize != null) return text.titleFontSize
    const radius = ctx ? ctx.getLayoutRadius() : 120
    return Math.max(14, Math.min(28, Math.round(radius * 0.2)))
  }

  return {
    ...spec,
    extensionMark: [
      ...existing,
      {
        type: 'text',
        visible: true,
        zIndex: 999,
        style: {
          text: (_datum: Datum, ctx?: PivotGaugeMarkContext) =>
            text?.titleText != null ? String(text.titleText) : formatRowsTitle(getPivotCellRows(ctx, fallbackRows)),
          fill: text?.titleColor as string | undefined,
          fontFamily: config?.fontFamily as string | undefined,
          fontWeight: text?.titleFontWeight ?? 500,
          fontSize: (_datum: Datum, ctx?: PivotGaugeMarkContext) => resolveFontSize(ctx),
          maxLineWidth: (_datum: Datum, ctx?: PivotGaugeMarkContext) =>
            ctx ? Math.max(48, ctx.getLayoutRadius() * innerRadius * 1.4) : undefined,
          ellipsis: '...',
          textAlign: 'center',
          textBaseline: semiCircle ? 'alphabetic' : 'middle',
          x: (_datum: Datum, ctx?: PivotGaugeMarkContext) => (ctx ? ctx.getCenter().x : 0),
          y: (_datum: Datum, ctx?: PivotGaugeMarkContext) => (ctx ? ctx.getCenter().y : 0),
        },
      },
      {
        type: 'text',
        visible: true,
        zIndex: 999,
        style: {
          text: (_datum: Datum, ctx?: PivotGaugeMarkContext) =>
            text?.subTitleText != null
              ? String(text.subTitleText)
              : formatRowsSubTitle(getPivotCellRows(ctx, fallbackRows)),
          fill: text?.subTitleColor as string | undefined,
          fillOpacity: text?.subTitleOpacity ?? 0.8,
          fontFamily: config?.fontFamily as string | undefined,
          fontSize: text?.subTitleFontSize ?? 11,
          maxLineWidth: (_datum: Datum, ctx?: PivotGaugeMarkContext) =>
            ctx ? Math.max(48, ctx.getLayoutRadius() * innerRadius * 1.4) : undefined,
          ellipsis: '...',
          textAlign: 'center',
          textBaseline: 'bottom',
          x: (_datum: Datum, ctx?: PivotGaugeMarkContext) => (ctx ? ctx.getCenter().x : 0),
          y: (_datum: Datum, ctx?: PivotGaugeMarkContext) =>
            ctx ? ctx.getCenter().y - Math.round(resolveFontSize(ctx) * (semiCircle ? 0.82 : 0.55)) - gap : 0,
        },
      },
    ],
  } as unknown as ISpec
}
