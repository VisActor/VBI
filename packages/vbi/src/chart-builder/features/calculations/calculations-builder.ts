import type * as Y from 'yjs'
import type { VBIChartCalculation } from 'src/types'
import { CalculationsBuilder } from 'src/query-builder/features/calculations/calculations-builder'
import { ChartCalculationNodeBuilder } from './calculation-node-builder'

/** @description 图表计算列集合构建器，支持为计算列配置编码与数值格式。 */
export class ChartCalculationsBuilder extends CalculationsBuilder<VBIChartCalculation, ChartCalculationNodeBuilder> {
  protected createNode(yMap: Y.Map<any>): ChartCalculationNodeBuilder {
    return new ChartCalculationNodeBuilder(yMap)
  }
}
