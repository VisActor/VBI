import {
  getDefaultGaugeAngles,
  getDefaultGaugeGeometry,
  getLightColor,
  getLightGaugeAxis,
  getLightGaugeCenterText,
  getLightGaugePointer,
  getLightGaugeTrack,
  getLightLegend,
  getLightPivotChartGridConfig,
  getLightTooltip,
} from '../common'

export const getGaugeTheme = () => ({
  animation: { morph: true },
  backgroundColor: 'transparent',
  color: getLightColor(),
  legend: getLightLegend(),
  tooltip: getLightTooltip(),
  ...getDefaultGaugeGeometry(),
  ...getDefaultGaugeAngles(),
  roundCap: false,
  cornerRadius: 0,
  pointer: getLightGaugePointer(),
  track: getLightGaugeTrack(),
  axis: getLightGaugeAxis(),
  centerText: getLightGaugeCenterText(),
  pivotGrid: getLightPivotChartGridConfig(),
})

export const getGaugeSegmentTheme = () => ({
  ...getGaugeTheme(),
  padAngle: 0,
})
