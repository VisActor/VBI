import type { IGaugeChartSpec } from '@visactor/vchart'
import { autoFormatter, createFormatter, createFormatterByMeasure, findMeasureById } from 'src/pipeline/utils'
import type { AdvancedVSeed, Datum, GaugeConfig, Measure, Measures, VChartSpecPipe } from 'src/types'
import { resolveGaugeRange, resolveGaugeSegmentRange, type GaugeRangeResolver } from '../dataset/datasetGauge'
import {
  appendExtensionMarks,
  estimateTextWidth,
  getGaugeGeometry,
  getGaugePoint,
  getGaugeTickLabelFontSize,
  getInnerTrackWidth,
  getRadialTextAlign,
  getRadialTextBaseline,
  getValueAngleRadian,
  isCompactGaugeTickLayout,
  isSemiCircleGauge,
  type GaugeMarkContext,
} from '../markStyle/gaugeGeometryUtils'

const getGaugeTickInfo = (advancedVSeed: AdvancedVSeed, resolveRange: GaugeRangeResolver = resolveGaugeRange) => {
  const { chartType, measures = [], datasetReshapeInfo, locale } = advancedVSeed
  const config = (advancedVSeed.config[chartType] ?? {}) as GaugeConfig
  const axis = config.axis
  const { min, max } = resolveRange(advancedVSeed)
  const tickCount = Math.max(2, axis?.tickCount ?? 5)
  const span = max - min
  const majorValues = Array.from({ length: tickCount }, (_, index) => min + (span * index) / (tickCount - 1))

  const firstMeasureId = Object.keys(datasetReshapeInfo[0].foldInfo.foldMap)[0]
  const measure = firstMeasureId ? findMeasureById(measures as Measures, firstMeasureId) : (measures[0] as Measure)
  const formatter = axis?.numFormat
    ? createFormatter(axis.numFormat, locale)
    : axis?.autoFormat !== false
      ? (value: number | string) => autoFormatter(value, locale)
      : createFormatterByMeasure(measure)

  const formattedLabels = majorValues.map((value) => formatter(value))
  const baseLabelFontSize = axis?.label?.labelFontSize ?? 12
  const maxTickLabel = formattedLabels.reduce(
    (longest, current) => (estimateTextWidth(current, 1) > estimateTextWidth(longest, 1) ? current : longest),
    '',
  )

  return {
    min,
    max,
    span,
    tickCount,
    majorValues,
    formattedLabels,
    maxTickLabel,
    baseLabelFontSize,
  }
}

const createGaugeAxis = (resolveRange: GaugeRangeResolver): VChartSpecPipe => {
  return (spec, context) => {
    const { advancedVSeed } = context
    const { chartType } = advancedVSeed
    const config = (advancedVSeed.config[chartType] ?? {}) as GaugeConfig
    const axis = config.axis ?? {}
    const { outerRadius, innerRadius, startAngle, endAngle } = getGaugeGeometry(config)
    const semiCircle = isSemiCircleGauge(startAngle, endAngle)
    const { min, max, span, tickCount, majorValues, formattedLabels, maxTickLabel, baseLabelFontSize } =
      getGaugeTickInfo(advancedVSeed, resolveRange)
    const isCommonChart = (spec as unknown as Record<string, unknown>).type === 'common'

    const baseSpec = {
      ...spec,
      axes: [
        {
          orient: 'angle',
          type: 'linear',
          visible: false,
          min,
          max,
          nice: false,
          zero: false,
          startAngle,
          endAngle,
          ...(isCommonChart && semiCircle ? { center: { x: '50%', y: '72%' }, layoutRadius: 'auto' as const } : {}),
          grid: { visible: false },
          label: { visible: false },
        },
        {
          orient: 'radius',
          ...(isCommonChart ? { type: 'band' as const } : {}),
          visible: false,
        },
      ],
    } as IGaugeChartSpec

    if (axis.enable === false) {
      return baseSpec
    }

    const marks: Record<string, unknown>[] = []
    const getTickSpace = (ctx?: GaugeMarkContext) => getInnerTrackWidth(ctx) * 0.35
    const getLabelOffset = (ctx?: GaugeMarkContext) => getInnerTrackWidth(ctx) + 4
    const midRingRadius = (outerRadius + innerRadius) / 2
    const tickColor = axis.tick?.tickColor as string | undefined
    const majorTickSize = axis.tick?.tickSize ?? 5
    const subTickCount = Math.max(1, axis.subTick?.tickCount ?? 4)
    const subTickSize = axis.subTick?.tickSize ?? 3

    if (axis.tick?.enable !== false) {
      majorValues.forEach((rawValue, index) => {
        const insetValue = index === 0 ? min + span * 0.01 : index === tickCount - 1 ? max - span * 0.01 : rawValue
        const angleRad = getValueAngleRadian(insetValue, min, max, startAngle, endAngle)
        marks.push({
          type: 'symbol',
          visible: true,
          style: {
            x: (_datum: Datum, ctx?: GaugeMarkContext) =>
              getGaugePoint(angleRad, innerRadius, -getTickSpace(ctx), ctx)[0],
            y: (_datum: Datum, ctx?: GaugeMarkContext) =>
              getGaugePoint(angleRad, innerRadius, -getTickSpace(ctx), ctx)[1],
            size: majorTickSize,
            fill: tickColor,
          },
        })
      })

      if (axis.subTick?.enable !== false) {
        for (let i = 0; i < tickCount - 1; i += 1) {
          const segStart = majorValues[i]
          const segStep = (majorValues[i + 1] - segStart) / (subTickCount + 1)
          for (let j = 1; j <= subTickCount; j += 1) {
            const angleRad = getValueAngleRadian(segStart + segStep * j, min, max, startAngle, endAngle)
            marks.push({
              type: 'symbol',
              visible: true,
              style: {
                x: (_datum: Datum, ctx?: GaugeMarkContext) =>
                  getGaugePoint(angleRad, innerRadius, -getTickSpace(ctx), ctx)[0],
                y: (_datum: Datum, ctx?: GaugeMarkContext) =>
                  getGaugePoint(angleRad, innerRadius, -getTickSpace(ctx), ctx)[1],
                size: subTickSize,
                fill: tickColor,
              },
            })
          }
        }
      }
    }

    if (axis.label?.enable !== false) {
      majorValues.forEach((value, index) => {
        const isEndpoint = index === 0 || index === tickCount - 1
        const angleRad = getValueAngleRadian(value, min, max, startAngle, endAngle)
        const dx = -Math.cos(angleRad)
        const dy = -Math.sin(angleRad)
        const radialAlign = getRadialTextAlign(dx)
        const radialBaseline = getRadialTextBaseline(dx, dy)
        const useCompact = (ctx?: GaugeMarkContext) =>
          isCompactGaugeTickLayout(innerRadius, maxTickLabel, baseLabelFontSize, ctx)

        marks.push({
          type: 'text',
          visible: true,
          style: {
            visible: (_datum: Datum, ctx?: GaugeMarkContext) => isEndpoint || !useCompact(ctx),
            x: (_datum: Datum, ctx?: GaugeMarkContext) => {
              if (isEndpoint && semiCircle && useCompact(ctx)) {
                return getGaugePoint(angleRad, midRingRadius, 0, ctx)[0]
              }
              return getGaugePoint(angleRad, innerRadius, -getLabelOffset(ctx), ctx)[0]
            },
            y: (_datum: Datum, ctx?: GaugeMarkContext) => {
              if (isEndpoint && semiCircle && useCompact(ctx)) {
                return ctx!.getCenter().y + 8
              }
              return getGaugePoint(angleRad, innerRadius, -getLabelOffset(ctx), ctx)[1]
            },
            text: formattedLabels[index],
            textAlign: (_datum: Datum, ctx?: GaugeMarkContext) =>
              isEndpoint && semiCircle && useCompact(ctx) ? 'center' : radialAlign,
            textBaseline: (_datum: Datum, ctx?: GaugeMarkContext) =>
              isEndpoint && semiCircle && useCompact(ctx) ? 'top' : radialBaseline,
            fill: axis.label?.labelColor as string | undefined,
            fontFamily: config.fontFamily as string | undefined,
            fontSize: (_datum: Datum, ctx?: GaugeMarkContext) => getGaugeTickLabelFontSize(baseLabelFontSize, ctx),
          },
        })
      })
    }

    return appendExtensionMarks(baseSpec, marks)
  }
}

export const gaugeAxis: VChartSpecPipe = createGaugeAxis(resolveGaugeRange)
export const gaugeSegmentAxis: VChartSpecPipe = createGaugeAxis(resolveGaugeSegmentRange)
