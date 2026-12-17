import type { Locale } from '../../i18n'
import type {
  AnnotationArea,
  AnnotationDifferenceLine,
  AnnotationHorizontalLine,
  AnnotationPoint,
  AnnotationVerticalLine,
  BackgroundColor,
  BarLikeAnimation,
  BarMaxWidth,
  BarStyle,
  Brush,
  CornerRadius,
  CrosshairRect,
  Dataset,
  DimensionLinkage,
  Label,
  Legend,
  Page,
  RegionPadding,
  Sort,
  SortLegend,
  StackCornerRadius,
  Theme,
  ColumnWidths,
  Tooltip,
  WaterfallCalculationMode,
  WaterfallColor,
  WaterfallDimension,
  WaterfallLeaderLine,
  WaterfallMeasure,
  WaterfallStackLabel,
  WaterfallTotal,
  XBandAxis,
  YLinearAxis,
} from '../../properties'

/**
 * @description 瀑布图，用于展示数值从起始状态经过多次正向增加与负向减少后，最终汇总至总计值的累积变化过程
 * 适用场景:
 * - 财务利润构成与收支拆解分析
 * - 指标增量/减量归因分析
 * - 阶段性变化与最终汇总结果对比
 * @encoding
 * 瀑布图支持以下视觉通道:
 * `xAxis`  : x轴通道, 支持`多个维度`, 按维度值映射至类目轴
 * `yAxis`  : y轴通道, 支持`多个指标`, 按指标值映射至数值轴
 * `detail` : 细分通道, 支持`多个维度`, 在同一个颜色系列下展示更细粒度的数据
 * `color`  : 颜色通道, 支持`多个维度`或 `一个指标`; 未显式配置时自动按增加、减少、总计三种状态着色
 * `tooltip`: 提示通道, 支持`多个维度`与 `多个指标`, 鼠标悬停时展示
 * `label`  : 标签通道, 支持`多个维度`与 `多个指标`, 在柱体上展示数据标签
 * @warning
 * 数据要求:
 * - 至少1个数值字段（指标）
 * - 默认在末尾自动追加总计柱（可通过 `total.enable = false` 关闭）
 * @recommend
 * - 推荐字段配置: `1`个指标, `1`个维度
 * - 支持数据重塑: 至少`1`个指标, `0`个维度
 */
export interface Waterfall {
  /**
   * @description 瀑布图，展示正向增加、负向减少及最终总计的累积变化过程
   * @type {'waterfall'}
   * @example 'waterfall'
   */
  chartType: 'waterfall'

  /**
   * @description 符合TidyData规范且已聚合的数据集
   * @type {Array<Record<string|number, any>>}
   * @example [{category: '期初', value: 120}, {category: '新增', value: 80}, {category: '流失', value: -35}]
   */
  dataset: Dataset

  /**
   * @description 瀑布图的维度配置，第一个维度映射到X轴
   * @example [{id: 'category', alias: '项目'}]
   */
  dimensions?: WaterfallDimension[]

  /**
   * @description 瀑布图的指标配置，映射到Y轴展示增减量
   * @example [{id: 'value', alias: '金额'}]
   */
  measures?: WaterfallMeasure[]

  /**
   * @description 分页配置
   */
  page?: Page

  /**
   * @description 图表背景颜色，默认透明
   */
  backgroundColor?: BackgroundColor

  /**
   * @description 颜色配置；默认使用 positiveColor / negativeColor / total.totalColor 区分增加、减少与总计
   */
  color?: WaterfallColor

  /**
   * @description 总计柱配置，支持末尾自动汇总或按数据字段标记总计/小计
   */
  total?: WaterfallTotal

  /**
   * @description 柱子之间的连接引导线配置
   */
  leaderLine?: WaterfallLeaderLine

  /**
   * @description 瀑布图堆叠总值/变化值标签配置
   */
  stackLabel?: WaterfallStackLabel

  /**
   * @description 瀑布图计算方向，increase 表示正向累计，decrease 表示逆向递减
   * @default 'increase'
   */
  calculationMode?: WaterfallCalculationMode

  /**
   * @description 柱体内部数据标签配置
   */
  label?: Label

  /**
   * @description 图例配置
   */
  legend?: Legend

  /**
   * @description 绘图区内边距，映射到 VChart 的 region[0].padding
   */
  regionPadding?: RegionPadding

  /**
   * @description 提示信息配置
   */
  tooltip?: Tooltip

  /**
   * @description 框选配置
   */
  brush?: Brush

  /**
   * @description 动画配置
   */
  animation?: BarLikeAnimation

  /**
   * @description X轴（类目轴）配置
   */
  xAxis?: XBandAxis

  /**
   * @description Y轴（数值轴）配置
   */
  yAxis?: YLinearAxis

  /**
   * @description X轴排序配置
   */
  sort?: Sort

  /**
   * @description 图例排序配置
   */
  sortLegend?: SortLegend

  /**
   * @description 自定义列宽配置（支持按字段 ID、指标名称行表头及透视展开列路径设置列宽，单位 px）
   */
  columnWidths?: ColumnWidths
  /**
   * @description 主题配置
   * @default 'light'
   */
  theme?: Theme

  /**
   * @description 垂直提示框配置
   */
  crosshairRect?: CrosshairRect

  /**
   * @description 柱体圆角配置
   */
  cornerRadius?: CornerRadius

  /**
   * @description 是否使用整组堆叠圆角
   */
  stackCornerRadius?: StackCornerRadius

  /**
   * @description 柱子的最大宽度
   */
  barMaxWidth?: BarMaxWidth

  /**
   * @description 柱体样式配置，支持全局样式与条件样式
   */
  barStyle?: BarStyle | BarStyle[]

  /**
   * @description 标注点配置
   */
  annotationPoint?: AnnotationPoint | AnnotationPoint[]

  /**
   * @description 竖直标注线配置
   */
  annotationVerticalLine?: AnnotationVerticalLine | AnnotationVerticalLine[]

  /**
   * @description 水平标注线配置
   */
  annotationHorizontalLine?: AnnotationHorizontalLine | AnnotationHorizontalLine[]

  /**
   * @description 标注区域配置
   */
  annotationArea?: AnnotationArea | AnnotationArea[]

  /**
   * @description 差异标注线配置
   */
  annotationDifferenceLine?: AnnotationDifferenceLine | AnnotationDifferenceLine[]

  /**
   * @description 透视/组合图表维度联动配置
   */
  dimensionLinkage?: DimensionLinkage

  /**
   * @description 图表语言配置
   * @default 'zh-CN'
   */
  locale?: Locale
}
