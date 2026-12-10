import type { VBIChartCalculation, VBIMeasureFormat } from 'src/types'
import { CalculationNodeBuilder } from 'src/query-builder/features/calculations/calculation-node-builder'

/** @description 图表计算列节点构建器，在查询计算列基础上补充图表编码与格式配置。 */
export class ChartCalculationNodeBuilder extends CalculationNodeBuilder<VBIChartCalculation> {
  /** @description 获取图表编码位置。 */
  getEncoding(): VBIChartCalculation['encoding'] | undefined {
    return this.yMap.get('encoding')
  }

  /** @description 设置图表编码位置。 */
  setEncoding(encoding: NonNullable<VBIChartCalculation['encoding']>): this {
    this.yMap.set('encoding', encoding)
    return this
  }

  /** @description 清除图表编码位置。 */
  clearEncoding(): this {
    this.yMap.delete('encoding')
    return this
  }

  /** @description 获取数值格式配置。 */
  getFormat(): VBIMeasureFormat | undefined {
    return this.yMap.get('format')
  }

  /** @description 设置数值格式配置。 */
  setFormat(format: VBIMeasureFormat): this {
    this.yMap.set('format', format)
    return this
  }

  /** @description 清除数值格式配置。 */
  clearFormat(): this {
    this.yMap.delete('format')
    return this
  }
}
