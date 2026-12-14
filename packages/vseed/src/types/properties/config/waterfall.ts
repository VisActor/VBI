import { z } from 'zod'
import { zBrushConfig } from '../brush/zBrush'
import { zNumFormat } from '../format'
import { zRegionPadding } from '../regionPadding'
import { zBarLikeAnimation } from './animation'
import { zAnnotationConfig } from './annotation/zAnnotation'
import { zXBandAxis, zYLinearAxis } from './axes'
import { zBackgroundColor } from './backgroundColor/backgroundColor'
import { zBarMaxWidth } from './barWidth'
import { zColor, type Color } from './color/color'
import { zCornerRadius } from './cornerRadius'
import { zCrosshairRect } from './crosshair'
import { zDimensionLinkage } from './dimensionLinkage/dimensionLinkage'
import { zLabel } from './label'
import { zLegend } from './legend/legend'
import { zPivotChartGridConfig } from './pivotGrid'
import { zStackCornerRadius } from './stackCornerRadius/stackCornerRadius'
import { zTooltip } from './tooltip/tooltip'

export const zWaterfallColor = zColor.extend({
  /**
   * @description 正向增加柱体的颜色
   */
  positiveColor: z.string().nullish(),
  /**
   * @description 负向减少柱体的颜色
   */
  negativeColor: z.string().nullish(),
})

export type WaterfallColor = Color & {
  /**
   * @description 正向增加柱体的颜色
   */
  positiveColor?: string
  /**
   * @description 负向减少柱体的颜色
   */
  negativeColor?: string
}

export const zWaterfallTotal = z.object({
  /**
   * @description 是否展示总计柱，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 总计柱的类目文本，默认随语言显示“总计”或“Total”
   */
  text: z.string().nullish(),
  /**
   * @description 数据驱动总计/小计的标记字段名，对应 VChart total.type = 'field'
   */
  tagField: z.string().nullish(),
  /**
   * @description 数据驱动总计/小计的值字段名
   */
  valueField: z.string().nullish(),
  /**
   * @description 数据驱动总计/小计的起始值字段名
   */
  startField: z.string().nullish(),
  /**
   * @description 数据驱动小计汇总前序柱子数量的字段名
   */
  collectCountField: z.string().nullish(),
  /**
   * @description 总计柱颜色
   */
  totalColor: z.string().nullish(),
})

export const zWaterfallLeaderLine = z.object({
  /**
   * @description 是否展示柱子之间的连接引导线，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 引导线颜色
   */
  lineColor: z.string().nullish(),
  /**
   * @description 引导线宽度
   */
  lineWidth: z.number().nullish(),
  /**
   * @description 引导线虚线配置
   */
  lineDash: z.array(z.number()).nullish(),
})

export const zWaterfallStackLabel = z.object({
  /**
   * @description 是否展示瀑布图堆叠总值/变化值标签，默认 true
   */
  enable: z.boolean().nullish(),
  /**
   * @description 标签位置：随增减方向、居中、顶部或底部
   */
  position: z.enum(['withChange', 'middle', 'max', 'min']).nullish(),
  /**
   * @description 标签展示数值类型：change 表示增减变化量，absolute 表示累计值
   */
  valueType: z.enum(['change', 'absolute']).nullish(),
  /**
   * @description 标签偏移量
   */
  offset: z.number().nullish(),
  /**
   * @description 标签文字颜色
   */
  labelColor: z.string().nullish(),
  /**
   * @description 标签字号
   */
  labelFontSize: z.number().nullish(),
  /**
   * @description 标签字重
   */
  labelFontWeight: z.union([z.number(), z.string()]).nullish(),
  /**
   * @description 是否自动格式化数值
   */
  autoFormat: z.boolean().nullish(),
  /**
   * @description 自定义数值格式
   */
  numFormat: zNumFormat.nullish(),
})

export const zWaterfallCalculationMode = z.enum(['increase', 'decrease'])

export const zWaterfallConfig = z.object({
  backgroundColor: zBackgroundColor.nullish(),
  fontFamily: z.string().nullish(),
  label: zLabel.nullish(),
  color: zWaterfallColor.nullish(),
  tooltip: zTooltip.nullish(),
  legend: zLegend.nullish(),
  regionPadding: zRegionPadding.nullish(),
  xAxis: zXBandAxis.nullish(),
  yAxis: zYLinearAxis.nullish(),
  crosshairRect: zCrosshairRect.nullish(),
  cornerRadius: zCornerRadius.nullish(),
  stackCornerRadius: zStackCornerRadius.nullish(),
  barMaxWidth: zBarMaxWidth.nullish(),
  pivotGrid: zPivotChartGridConfig.nullish(),
  annotation: zAnnotationConfig.nullish(),
  dimensionLinkage: zDimensionLinkage.nullish(),
  brush: zBrushConfig.nullish(),
  animation: zBarLikeAnimation.nullish(),
  total: zWaterfallTotal.nullish(),
  leaderLine: zWaterfallLeaderLine.nullish(),
  stackLabel: zWaterfallStackLabel.nullish(),
  calculationMode: zWaterfallCalculationMode.nullish(),
})

export type WaterfallTotal = z.infer<typeof zWaterfallTotal>
export type WaterfallLeaderLine = z.infer<typeof zWaterfallLeaderLine>
export type WaterfallStackLabel = z.infer<typeof zWaterfallStackLabel>
export type WaterfallCalculationMode = z.infer<typeof zWaterfallCalculationMode>
export type WaterfallConfig = z.infer<typeof zWaterfallConfig>
