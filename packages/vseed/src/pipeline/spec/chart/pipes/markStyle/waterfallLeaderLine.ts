import type { IWaterfallChartSpec } from '@visactor/vchart'
import type { VChartSpecPipe, WaterfallConfig } from 'src/types'

export const waterfallLeaderLine: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const config = advancedVSeed.config[advancedVSeed.chartType] as WaterfallConfig | undefined
  const leaderLine = config?.leaderLine
  if (!leaderLine) {
    return spec
  }

  return {
    ...spec,
    leaderLine: {
      visible: leaderLine.enable !== false,
      style: {
        stroke: leaderLine.lineColor as string | undefined,
        lineWidth: leaderLine.lineWidth as number | undefined,
        lineDash: leaderLine.lineDash as number[] | undefined,
      },
    },
  } as IWaterfallChartSpec
}
