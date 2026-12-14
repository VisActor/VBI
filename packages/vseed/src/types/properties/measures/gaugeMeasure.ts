import type { BaseMeasure } from './baseMeasure'

export type GaugeMeasure = BaseMeasure & {
  /**
   * @description 指标映射的通道
   * - value: 映射到仪表盘目标值通道
   * - min: 映射到仪表盘最小值通道
   * - max: 映射到仪表盘最大值通道
   * - detail: 映射到细分通道
   * - color: 映射到连续色阶颜色通道
   * - tooltip: 映射到提示通道
   */
  encoding?: 'value' | 'min' | 'max' | 'detail' | 'color' | 'tooltip'
}

export type GaugeSegmentMeasure = BaseMeasure & {
  /**
   * @description 分段仪表盘指标映射的通道
   * - value: 映射到仪表盘目标值通道
   * - min: 映射到仪表盘最小值通道
   * - max: 映射到仪表盘最大值通道
   * - detail: 映射到细分通道
   * - color: 映射到连续色阶颜色通道
   * - tooltip: 映射到提示通道
   */
  encoding?: 'value' | 'min' | 'max' | 'detail' | 'color' | 'tooltip'
}
