import type { VBIChartBuildVSeedContext } from 'src/types'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from '../types'

export type ChartVSeedStrategy = (
  context: VBIChartBuildVSeedContext<DefaultVBIQueryDSL, DefaultVBISeedDSL>,
) => Promise<DefaultVBISeedDSL>
