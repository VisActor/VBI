import { ChartTypeEnum } from '@visactor/vseed'
import { buildBaseVSeed } from './base'
import { buildTableVSeed } from './table'
import type { ChartVSeedStrategy } from './types'

const CHART_VSEED_STRATEGIES: Partial<Record<string, ChartVSeedStrategy>> = {
  [ChartTypeEnum.Table]: buildTableVSeed,
}

export const resolveChartVSeedStrategy = (chartType: string): ChartVSeedStrategy =>
  CHART_VSEED_STRATEGIES[chartType] ?? buildBaseVSeed

export { buildBaseVSeed, buildTableVSeed }
export type { ChartVSeedStrategy } from './types'
