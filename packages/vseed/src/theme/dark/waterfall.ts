import {
  getDarkBandAxis,
  getDarkBrushConfig,
  getDarkCrosshairRect,
  getDarkLabel,
  getDarkLegend,
  getDarkLinearAxis,
  getDarkPivotChartGridConfig,
  getDarkTooltip,
  getDarkWaterfallColor,
  getDarkWaterfallLeaderLine,
  getDarkWaterfallStackLabel,
  getDarkWaterfallTotal,
} from '../common'
import { getDarkAnnotation } from '../common/annotaion'

export const getWaterfallTheme = () => ({
  animation: { morph: true },
  backgroundColor: 'transparent',
  color: getDarkWaterfallColor(),
  label: {
    ...getDarkLabel(),
    enable: false,
  },
  legend: getDarkLegend(),
  tooltip: getDarkTooltip(),
  brush: getDarkBrushConfig(),
  xAxis: getDarkBandAxis(),
  yAxis: getDarkLinearAxis(),
  crosshairRect: getDarkCrosshairRect(),
  cornerRadius: 0,
  stackCornerRadius: false,
  pivotGrid: getDarkPivotChartGridConfig(),
  annotation: getDarkAnnotation(),
  total: getDarkWaterfallTotal(),
  leaderLine: getDarkWaterfallLeaderLine(),
  stackLabel: getDarkWaterfallStackLabel(),
  calculationMode: 'increase' as const,
})
