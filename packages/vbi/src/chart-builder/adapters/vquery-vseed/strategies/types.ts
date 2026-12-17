import type { QueryExecutionContext } from 'src/query-builder/profile/context'
import type { VBIChartBuildVSeedContext } from 'src/types'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from '../types'

export interface VSeedEnrichContext extends VBIChartBuildVSeedContext<DefaultVBIQueryDSL, DefaultVBISeedDSL> {
  /** @description 默认查询路径下已解析的连接上下文，供策略复用同一连接与 schema 做补充统计；自定义 query adapter 时为 undefined。 */
  queryContext?: QueryExecutionContext
}

export interface VSeedChartStrategy<TSeed extends DefaultVBISeedDSL = DefaultVBISeedDSL> {
  /** @description 该策略适用的图表类型列表。 */
  readonly chartTypes: readonly string[]
  /** @description 基于已组装的基础 VSeed 执行图表专属增强。 */
  enrich: (seed: TSeed, context: VSeedEnrichContext) => Promise<TSeed> | TSeed
}
