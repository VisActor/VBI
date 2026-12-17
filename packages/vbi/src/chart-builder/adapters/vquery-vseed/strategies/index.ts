import { tableVSeedStrategy } from './table'
import type { VSeedChartStrategy } from './types'

const chartStrategies: readonly VSeedChartStrategy<any>[] = [tableVSeedStrategy]

const strategyMap = new Map<string, VSeedChartStrategy<any>>(
  chartStrategies.flatMap((strategy) => strategy.chartTypes.map((chartType) => [chartType, strategy] as const)),
)

export const findVSeedStrategy = (chartType: string): VSeedChartStrategy<any> | undefined => strategyMap.get(chartType)

export { tableVSeedStrategy }
export type { VSeedChartStrategy, VSeedEnrichContext } from './types'
