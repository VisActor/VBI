import type { IGaugeChartSpec } from '@visactor/vchart'
import type { AdvancedVSeed, Datum, GaugeConfig, GaugeSegmentConfig, VChartSpecPipe } from 'src/types'
import {
  hasExplicitGaugeSegments,
  resolveGaugeRange,
  resolveGaugeSegmentRange,
  type GaugeRangeResolver,
} from '../dataset/datasetGauge'
import {
  appendExtensionMarks,
  degreeToRadian,
  getGaugeGeometry,
  getGaugeSeriesRows,
  getValueAngleDegree,
  type GaugeMarkContext,
} from './gaugeGeometryUtils'

const buildTrianglePointerPath = (scaleX: number, scaleY: number) =>
  `M 0 ${4 * scaleY} L ${-11 * scaleX} ${32 * scaleY} H ${11 * scaleX} Z`

type PointerVisibilityResolver = (params: {
  advancedVSeed: AdvancedVSeed
  rows: Datum[]
  pointerValue: number
  max: number
}) => boolean

const createGaugePointer = (
  resolveRange: GaugeRangeResolver,
  resolveVisible: PointerVisibilityResolver,
): VChartSpecPipe => {
  return (spec, context) => {
    const { advancedVSeed } = context
    const config = advancedVSeed.config[advancedVSeed.chartType] as (GaugeConfig | GaugeSegmentConfig) | undefined
    const pointer = config?.pointer
    if (!pointer) {
      return spec
    }

    const isCommonChart = (spec as unknown as Record<string, unknown>).type === 'common'
    const baseSpec = isCommonChart
      ? spec
      : ({
          ...spec,
          pointer: { visible: false },
          pin: { visible: false },
          pinBackground: { visible: false },
        } as IGaugeChartSpec)

    if (pointer.enable === false) {
      return baseSpec
    }

    const { innerRadius, startAngle, endAngle } = getGaugeGeometry(config)
    const { min, max, value: fallbackValue } = resolveRange(advancedVSeed)
    const { id: dataId, foldInfo } = advancedVSeed.datasetReshapeInfo[0]
    const valueField = foldInfo.measureValue
    const fallbackRows = advancedVSeed.dataset as Datum[]

    const getPointerValue = (datum?: Datum, ctx?: GaugeMarkContext): number => {
      const rows = getGaugeSeriesRows(ctx, fallbackRows, dataId)
      if (rows.length > 1) {
        let sum = 0
        let count = 0
        for (const row of rows) {
          const raw = row?.[valueField]
          const numeric = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw)
          if (Number.isFinite(numeric)) {
            sum += numeric
            count += 1
          }
        }
        if (count > 0) return sum
      }
      const raw = datum?.[valueField] ?? rows[0]?.[valueField]
      const numeric = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw)
      return Number.isFinite(numeric) ? numeric : fallbackValue
    }

    const getDatumAngleDegree = (datum?: Datum, ctx?: GaugeMarkContext) =>
      getValueAngleDegree(getPointerValue(datum, ctx), min, max, startAngle, endAngle)

    const getScaleFactor = (ctx?: GaugeMarkContext) => (ctx ? Math.min(1, ctx.getLayoutRadius() / 140) : 1)
    const baseScaleX = pointer.width ?? 0.5
    const baseScaleY = pointer.height ?? 0.5

    const animationEnabled = config.animation?.enable !== false
    const appearDuration = config.animation?.params?.appear?.duration ?? 1000
    const appearEasing = config.animation?.params?.appear?.ease ?? 'cubicOut'
    const updateDuration = config.animation?.params?.update?.duration ?? Math.min(500, appearDuration)
    const updateEasing = config.animation?.params?.update?.ease ?? appearEasing
    const startAngleRad = degreeToRadian(startAngle + 90)

    return appendExtensionMarks(baseSpec, [
      {
        type: 'path',
        visible: true,
        zIndex: 999,
        animation: animationEnabled,
        ...(animationEnabled
          ? {
              animationAppear: {
                duration: appearDuration,
                easing: appearEasing,
                channel: {
                  angle: {
                    from: startAngleRad,
                  },
                },
              },
              animationUpdate: {
                duration: updateDuration,
                easing: updateEasing,
                channel: ['angle'],
              },
            }
          : {}),
        style: {
          visible: (datum: Datum, ctx?: GaugeMarkContext) => {
            const rows = getGaugeSeriesRows(ctx, fallbackRows, dataId)
            return resolveVisible({
              advancedVSeed,
              rows,
              pointerValue: getPointerValue(datum, ctx),
              max,
            })
          },
          path: (_datum: Datum, ctx?: GaugeMarkContext) => {
            const factor = getScaleFactor(ctx)
            return buildTrianglePointerPath(baseScaleX * factor, baseScaleY * factor)
          },
          angle: (datum: Datum, ctx?: GaugeMarkContext) => getDatumAngleDegree(datum, ctx) + 90,
          anchor: (_datum: Datum, ctx?: GaugeMarkContext) => (ctx ? [ctx.getCenter().x, ctx.getCenter().y] : [0, 0]),
          x: (_datum: Datum, ctx?: GaugeMarkContext) => (ctx ? ctx.getCenter().x : 0),
          y: (_datum: Datum, ctx?: GaugeMarkContext) =>
            ctx ? ctx.getCenter().y - innerRadius * ctx.getLayoutRadius() : 0,
          lineWidth: 2,
          stroke: pointer.stroke as string | undefined,
          fill: pointer.color as string | undefined,
        },
      },
    ])
  }
}

export const gaugePointer: VChartSpecPipe = createGaugePointer(resolveGaugeRange, ({ rows }) => rows.length <= 1)

export const gaugeSegmentPointer: VChartSpecPipe = createGaugePointer(
  resolveGaugeSegmentRange,
  ({ advancedVSeed, rows, pointerValue, max }) =>
    hasExplicitGaugeSegments(advancedVSeed) || rows.length <= 1 || pointerValue < max - 1e-9,
)
