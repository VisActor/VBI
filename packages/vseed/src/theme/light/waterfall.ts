import {
  getLightBandAxis,
  getLightBrushConfig,
  getLightCrosshairRect,
  getLightLabel,
  getLightLegend,
  getLightLinearAxis,
  getLightPivotChartGridConfig,
  getLightTooltip,
  getLightWaterfallColor,
  getLightWaterfallLeaderLine,
  getLightWaterfallStackLabel,
  getLightWaterfallTotal,
} from '../common'
import { getLightAnnotation } from '../common/annotaion'

export const getWaterfallTheme = () => ({
  animation: { morph: true },
  backgroundColor: 'transparent',
  color: getLightWaterfallColor(),
  label: {
    ...getLightLabel(),
    enable: false,
  },
  legend: getLightLegend(),
  tooltip: getLightTooltip(),
  brush: getLightBrushConfig(),
  xAxis: getLightBandAxis(),
  yAxis: getLightLinearAxis(),
  crosshairRect: getLightCrosshairRect(),
  cornerRadius: 0,
  stackCornerRadius: false,
  pivotGrid: getLightPivotChartGridConfig(),
  annotation: getLightAnnotation(),
  total: getLightWaterfallTotal(),
  leaderLine: getLightWaterfallLeaderLine(),
  stackLabel: getLightWaterfallStackLabel(),
  calculationMode: 'increase' as const,
})
