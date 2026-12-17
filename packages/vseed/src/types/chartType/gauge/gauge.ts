import type { Locale } from '../../i18n'
import type {
  BackgroundColor,
  Color,
  Dataset,
  DimensionLinkage,
  GaugeAxisConfig,
  GaugeCenterText,
  GaugeDimension,
  GaugeMeasure,
  GaugePointerConfig,
  GaugeTrackConfig,
  Legend,
  Page,
  PieLikeAnimation,
  RegionPadding,
  Theme,
  ColumnWidths,
  Tooltip,
} from '../../properties'

/**
 * @description 仪表盘（进度模式），用于展示核心 KPI 指标在既定范围（最小值至最大值）内的达成进度
 * 适用场景:
 * - 核心目标达成率、完成度监控
 * - 多同心进度环与连续色阶双维度对比
 * - 结合行/列透视展示多分组 KPI 仪表盘矩阵
 * @encoding
 * 仪表盘支持以下视觉通道:
 * `value`  : 目标值通道, 支持`1`个或多个指标
 * `min`    : 最小值通道, 可选, 动态指定表盘刻度下限
 * `max`    : 最大值通道, 可选, 动态指定表盘刻度上限
 * `color`  : 颜色通道, 支持维度（离散配色）或指标（连续色阶）
 * `detail` : 细分通道, 支持维度或指标
 * `tooltip`: 提示通道, 鼠标悬停时展示额外信息
 * `row`/`column`: 行/列透视通道, 自动渲染为多仪表盘矩阵
 * @warning
 * 数据要求:
 * - 至少1个数值字段（指标）
 * - 默认采用进度环（progress）模式与指针；如需阈值分段色带请使用 `gaugeSegment` 图表类型
 * @recommend
 * - 推荐字段配置: `1`个指标, `0`~`1`个维度
 * - 支持数据重塑: 至少`1`个指标, `0`个维度
 */
export interface Gauge {
  /**
   * @description 仪表盘（进度模式），用于展示核心指标在目标区间内的达成进度
   * @type {'gauge'}
   * @example 'gauge'
   */
  chartType: 'gauge'

  /**
   * @description 符合TidyData规范且已聚合的数据集
   * @type {Array<Record<string|number, any>>}
   * @example [{name: '目标达成率', value: 78}]
   */
  dataset: Dataset

  /**
   * @description 仪表盘维度配置，可用于类目名称、提示或行/列透视拆分多个仪表盘
   * @example [{id: 'name', alias: '指标'}]
   */
  dimensions?: GaugeDimension[]

  /**
   * @description 仪表盘指标配置，默认映射到 value 通道；支持通过 min / max 通道动态绑定表盘量程，或通过 color 通道映射连续色阶
   * @example [{id: 'value', alias: '达成率'}]
   */
  measures?: GaugeMeasure[]

  /**
   * @description 分页配置
   */
  page?: Page

  /**
   * @description 图表背景颜色，默认透明
   */
  backgroundColor?: BackgroundColor

  /**
   * @description 颜色配置
   */
  color?: Color

  /**
   * @description 图例配置（多环离散图例或连续色阶图例）
   */
  legend?: Legend

  /**
   * @description 仪表盘刻度最小值；未指定时优先读取 min 通道，否则默认为 0（若数据为负则自动向下适配）
   */
  min?: number

  /**
   * @description 仪表盘刻度最大值；未指定时优先读取 max 通道，否则根据数据量级自动适配（如 1、100 或合适上限）
   */
  max?: number

  /**
   * @description 进度环两端是否采用圆角端点
   * @default false
   */
  roundCap?: boolean

  /**
   * @description 进度条圆角半径
   */
  cornerRadius?: number

  /**
   * @description 外半径，取值范围 (0, 1]
   * @default 0.8
   */
  outerRadius?: number

  /**
   * @description 内半径，取值范围 [0, outerRadius)
   * @default 0.6
   */
  innerRadius?: number

  /**
   * @description 仪表盘起始角度（单位：度）
   * @default -180
   */
  startAngle?: number

  /**
   * @description 仪表盘结束角度（单位：度）
   * @default 0
   */
  endAngle?: number

  /**
   * @description 指针配置
   */
  pointer?: GaugePointerConfig

  /**
   * @description 背景轨道配置
   */
  track?: GaugeTrackConfig

  /**
   * @description 极坐标刻度轴配置
   */
  axis?: GaugeAxisConfig

  /**
   * @description 中心指标文本配置；默认自动展示格式化后的当前数值与指标名称，支持悬停联动更新，可通过 enable: false 关闭
   */
  centerText?: GaugeCenterText

  /**
   * @description 绘图区内边距
   */
  regionPadding?: RegionPadding

  /**
   * @description 提示信息配置
   */
  tooltip?: Tooltip

  /**
   * @description 动画配置
   */
  animation?: PieLikeAnimation

  /**
   * @description 透视/组合图表维度联动配置
   */
  dimensionLinkage?: DimensionLinkage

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
   * @description 图表语言配置
   * @default 'zh-CN'
   */
  locale?: Locale
}
