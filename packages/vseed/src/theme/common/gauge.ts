import type {
  GaugeAxisConfig,
  GaugeCenterTextConfig,
  GaugePointerConfig,
  GaugeTrackConfig,
  PieGeometry,
} from 'src/types'
import { getDarkLinearAxis, getLightLinearAxis } from './axes'
import { getDarkLabel, getLightLabel } from './label'
import { getDarkColorLegend, getDarkLegend, getLightColorLegend, getLightLegend } from './legend'
import { getDarkTableConfig, getLightPivotChartGridConfig, getLightTableConfig } from './table'

export const getDefaultGaugeGeometry = (): Required<Pick<PieGeometry, 'outerRadius' | 'innerRadius'>> => ({
  outerRadius: 0.8,
  innerRadius: 0.6,
})

export const getDefaultGaugeAngles = () => ({
  startAngle: -180,
  endAngle: 0,
})

export const getLightGaugePointer = (): GaugePointerConfig => ({
  enable: true,
  width: 0.5,
  height: 0.5,
  color: getLightLegend().pagerIconColor,
  stroke: getLightLabel().labelStroke,
})

export const getDarkGaugePointer = (): GaugePointerConfig => ({
  enable: true,
  width: 0.5,
  height: 0.5,
  color: getDarkLegend().labelColor,
  stroke: getDarkLabel().labelStroke,
})

export const getLightGaugeTrack = (): GaugeTrackConfig => ({
  enable: true,
  color: getLightColorLegend().railBackgroundColor,
  opacity: 1,
})

export const getDarkGaugeTrack = (): GaugeTrackConfig => ({
  enable: true,
  color: getDarkColorLegend().railBackgroundColor,
  opacity: 1,
})

export const getLightGaugeAxis = (): GaugeAxisConfig => ({
  enable: true,
  nice: true,
  zero: true,
  tickCount: 5,
  tick: {
    enable: true,
    tickColor: getLightPivotChartGridConfig().axisLabelColor,
    tickSize: 5,
  },
  subTick: {
    enable: true,
    tickCount: 4,
    tickSize: 3,
  },
  label: {
    enable: true,
    labelColor: getLightLinearAxis().label!.labelColor,
    labelFontSize: 12,
  },
  autoFormat: true,
})

export const getDarkGaugeAxis = (): GaugeAxisConfig => ({
  enable: true,
  nice: true,
  zero: true,
  tickCount: 5,
  tick: {
    enable: true,
    tickColor: getDarkColorLegend().handlerBorderColor,
    tickSize: 5,
  },
  subTick: {
    enable: true,
    tickCount: 4,
    tickSize: 3,
  },
  label: {
    enable: true,
    labelColor: getDarkLinearAxis().label!.labelColor,
    labelFontSize: 12,
  },
  autoFormat: true,
})

export const getLightGaugeCenterText = (): GaugeCenterTextConfig => ({
  enable: true,
  titleColor: getLightTableConfig().headerFontColor,
  subTitleColor: getLightLegend().labelColor,
  titleFontWeight: 500,
  subTitleOpacity: 0.8,
  gap: 6,
})

export const getDarkGaugeCenterText = (): GaugeCenterTextConfig => ({
  enable: true,
  titleColor: getDarkTableConfig().headerFontColor,
  subTitleColor: getDarkLegend().labelColor,
  titleFontWeight: 500,
  subTitleOpacity: 0.8,
  gap: 6,
})
