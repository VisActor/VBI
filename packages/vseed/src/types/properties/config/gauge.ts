import { z } from 'zod'
import { zBackgroundColor } from './backgroundColor/backgroundColor'
import { zColor } from './color/color'
import { zLegend } from './legend'
import { zTooltip } from './tooltip/tooltip'
import { zPivotChartGridConfig } from './pivotGrid'
import { zPieLikeAnimation } from './animation'
import { zPieGeometry } from './pieGeometry'
import { zRegionPadding } from '../regionPadding'
import { zDimensionLinkage } from './dimensionLinkage/dimensionLinkage'
import { zNumFormat } from '../format'

export const zGaugeSegmentBand = z.object({
  /**
   * @description 分段区间的上限值
   */
  value: z.number(),
  /**
   * @description 分段区间颜色
   */
  color: z.string().nullish(),
  /**
   * @description 分段区间标签名称
   */
  label: z.string().nullish(),
})

export const zGaugePointerConfig = z.object({
  /**
   * @description 是否显示指针，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 指针水平缩放比例，默认 0.5
   */
  width: z.number().nullish(),
  /**
   * @description 指针垂直缩放比例，默认 0.5
   */
  height: z.number().nullish(),
  /**
   * @description 指针填充颜色
   */
  color: z.string().nullish(),
  /**
   * @description 指针描边颜色
   */
  stroke: z.string().nullish(),
})

export const zGaugeTrackConfig = z.object({
  /**
   * @description 是否显示背景轨道，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 背景轨道颜色
   */
  color: z.string().nullish(),
  /**
   * @description 背景轨道不透明度
   */
  opacity: z.number().nullish(),
})

export const zGaugeAxisTickConfig = z.object({
  /**
   * @description 是否显示主刻度线，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 刻度线颜色
   */
  tickColor: z.string().nullish(),
  /**
   * @description 主刻度线长度
   */
  tickSize: z.number().nullish(),
})

export const zGaugeAxisSubTickConfig = z.object({
  /**
   * @description 是否显示次刻度线，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 每个主刻度区间内的次刻度数量
   */
  tickCount: z.number().nullish(),
  /**
   * @description 次刻度线长度
   */
  tickSize: z.number().nullish(),
})

export const zGaugeAxisLabelConfig = z.object({
  /**
   * @description 是否显示刻度标签，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 刻度标签颜色
   */
  labelColor: z.string().nullish(),
  /**
   * @description 刻度标签字号
   */
  labelFontSize: z.number().nullish(),
})

export const zGaugeAxisConfig = z.object({
  /**
   * @description 是否显示极坐标刻度轴，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 是否对刻度范围进行自动美化取整，默认 true；设为 false 时紧贴数据极值铺满表盘
   */
  nice: z.boolean().nullish(),
  /**
   * @description 是否强制包含 0 值作为刻度下限，默认 true
   */
  zero: z.boolean().nullish(),
  /**
   * @description 主刻度数量
   */
  tickCount: z.number().nullish(),
  /**
   * @description 主刻度线配置
   */
  tick: zGaugeAxisTickConfig.nullish(),
  /**
   * @description 次刻度线配置
   */
  subTick: zGaugeAxisSubTickConfig.nullish(),
  /**
   * @description 刻度标签配置
   */
  label: zGaugeAxisLabelConfig.nullish(),
  /**
   * @description 刻度标签自动格式化
   */
  autoFormat: z.boolean().nullish(),
  /**
   * @description 刻度标签自定义数值格式
   */
  numFormat: zNumFormat.nullish(),
})

/**
 * @description 仪表盘中心指标文案配置；默认开启并自动展示格式化后的当前值/总计与名称，支持悬停联动更新。
 */
export const zGaugeCenterText = z.object({
  /**
   * @description 是否展示中心指标文案，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 自定义主数值文案；未配置时自动展示格式化后的当前值或总计值
   */
  titleText: z.union([z.string(), z.number()]).nullish(),
  /**
   * @description 自定义副标签文案；未配置时自动展示当前维度/指标名称或“总计”
   */
  subTitleText: z.union([z.string(), z.number()]).nullish(),
})

export const zGaugeCenterTextConfig = zGaugeCenterText.extend({
  titleColor: z.string().nullish(),
  subTitleColor: z.string().nullish(),
  titleFontSize: z.number().positive().nullish(),
  titleFontWeight: z.union([z.number(), z.string()]).nullish(),
  subTitleFontSize: z.number().positive().nullish(),
  subTitleOpacity: z.number().min(0).max(1).nullish(),
  gap: z.number().nonnegative().nullish(),
})

export const zGaugeConfig = z.object({
  backgroundColor: zBackgroundColor.nullish(),
  fontFamily: z.string().nullish(),
  color: zColor.nullish(),
  legend: zLegend.nullish(),
  tooltip: zTooltip.nullish(),
  regionPadding: zRegionPadding.nullish(),
  pivotGrid: zPivotChartGridConfig.nullish(),
  dimensionLinkage: zDimensionLinkage.nullish(),
  animation: zPieLikeAnimation.nullish(),
  ...zPieGeometry.shape,
  centerText: zGaugeCenterTextConfig.nullish(),
  min: z.number().nullish(),
  max: z.number().nullish(),
  roundCap: z.boolean().nullish(),
  cornerRadius: z.number().nullish(),
  pointer: zGaugePointerConfig.nullish(),
  track: zGaugeTrackConfig.nullish(),
  axis: zGaugeAxisConfig.nullish(),
})

export const zGaugeSegmentConfig = zGaugeConfig.extend({
  segments: z.array(zGaugeSegmentBand).nullish(),
  padAngle: z.number().nullish(),
})

export type GaugeSegmentBand = z.infer<typeof zGaugeSegmentBand>
export type GaugePointerConfig = z.infer<typeof zGaugePointerConfig>
export type GaugeTrackConfig = z.infer<typeof zGaugeTrackConfig>
export type GaugeAxisTickConfig = z.infer<typeof zGaugeAxisTickConfig>
export type GaugeAxisSubTickConfig = z.infer<typeof zGaugeAxisSubTickConfig>
export type GaugeAxisLabelConfig = z.infer<typeof zGaugeAxisLabelConfig>
export type GaugeAxisConfig = z.infer<typeof zGaugeAxisConfig>
export type GaugeCenterText = z.infer<typeof zGaugeCenterText>
export type GaugeCenterTextConfig = z.infer<typeof zGaugeCenterTextConfig>
export type GaugeConfig = z.infer<typeof zGaugeConfig>
export type GaugeSegmentConfig = z.infer<typeof zGaugeSegmentConfig>
