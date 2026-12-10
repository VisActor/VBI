import type { VBIChartBuilderInterface, VBIChartDSL } from 'src/types'
import { buildQueryDSL } from 'src/query-builder/pipeline'
import { queryFromChart } from '../query-from-chart'

export const buildVQuery = (vbiDSL: VBIChartDSL, _builder: VBIChartBuilderInterface<any, any>) => {
  return buildQueryDSL(queryFromChart(vbiDSL))
}
