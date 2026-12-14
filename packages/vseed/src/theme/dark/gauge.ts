import {
  getDarkColor,
  getDarkGaugeAxis,
  getDarkGaugeCenterText,
  getDarkGaugePointer,
  getDarkGaugeTrack,
  getDarkLegend,
  getDarkPivotChartGridConfig,
  getDarkTooltip,
  getDefaultGaugeAngles,
  getDefaultGaugeGeometry,
} from '../common'

export const getGaugeTheme = () => ({
  animation: { morph: true },
  backgroundColor: 'transparent',
  color: getDarkColor(),
  legend: getDarkLegend(),
  tooltip: getDarkTooltip(),
  ...getDefaultGaugeGeometry(),
  ...getDefaultGaugeAngles(),
  roundCap: false,
  cornerRadius: 0,
  pointer: getDarkGaugePointer(),
  track: getDarkGaugeTrack(),
  axis: getDarkGaugeAxis(),
  centerText: getDarkGaugeCenterText(),
  pivotGrid: getDarkPivotChartGridConfig(),
})

export const getGaugeSegmentTheme = () => ({
  ...getGaugeTheme(),
  padAngle: 0,
})
