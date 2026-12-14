import type { Datum, GaugeConfig, VChartSpecPipe } from 'src/types'
import {
  appendExtensionMarks,
  degreeToRadian,
  getGaugeGeometry,
  getInnerTrackWidth,
  type GaugeMarkContext,
} from './gaugeGeometryUtils'

export const gaugeInnerTrack: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const config = advancedVSeed.config[advancedVSeed.chartType] as GaugeConfig
  const trackEnable = config.track?.enable !== false
  if (!trackEnable) {
    return spec
  }

  const { innerRadius, startAngle, endAngle } = getGaugeGeometry(config)
  const trackStyle = {
    fill: config.track?.color as string | undefined,
    fillOpacity: config.track?.opacity ?? 1,
  }

  return appendExtensionMarks(spec, [
    {
      type: 'arc',
      visible: true,
      zIndex: -1000,
      style: {
        startAngle: degreeToRadian(startAngle),
        endAngle: degreeToRadian(endAngle),
        outerRadius: (_datum: Datum, ctx?: GaugeMarkContext) => (ctx ? ctx.getLayoutRadius() * innerRadius : 0),
        innerRadius: (_datum: Datum, ctx?: GaugeMarkContext) => {
          if (!ctx) return 0
          return Math.max(0, ctx.getLayoutRadius() * innerRadius - getInnerTrackWidth(ctx))
        },
        x: (_datum: Datum, ctx?: GaugeMarkContext) => (ctx ? ctx.getCenter().x : 0),
        y: (_datum: Datum, ctx?: GaugeMarkContext) => (ctx ? ctx.getCenter().y : 0),
        ...trackStyle,
      },
    },
  ])
}
