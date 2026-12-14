import type { BaseDimension } from './baseDimension'

/**
 * 仪表盘中的维度
 */
export type GaugeDimension = BaseDimension & {
  /**
   * @description 维度映射的通道
   * - color: 映射到颜色/名称通道
   * - detail: 映射到细分通道
   * - tooltip: 映射到提示通道
   * - row: 映射到行透视通道
   * - column: 映射到列透视通道
   */
  encoding?: 'color' | 'detail' | 'tooltip' | 'row' | 'column'
}
