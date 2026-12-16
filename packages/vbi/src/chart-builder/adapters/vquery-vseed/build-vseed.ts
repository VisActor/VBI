import type { VBIChartSeedBuilder } from 'src/types'
import { resolveChartVSeedStrategy } from './strategies'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from './types'

export const buildVSeedDSL: VBIChartSeedBuilder<DefaultVBIQueryDSL, DefaultVBISeedDSL> = async (context) => {
  const strategy = resolveChartVSeedStrategy(context.vbiDSL.chartType)
  return strategy(context)
}
