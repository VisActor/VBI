import type { ISpec } from '@visactor/vchart'
import type { VChartSpecPipe, WaterfallConfig } from 'src/types'
import { yLinear } from './yLinear'

export const yLinearWaterfall: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const config = advancedVSeed.config?.[advancedVSeed.chartType] as WaterfallConfig | undefined

  if (config?.yAxis?.max !== true) {
    return yLinear(spec, context)
  }

  // Waterfall stacks deltas cumulatively, so clamping to single-delta max would clip the running total.
  const result = yLinear(spec, context) as ISpec
  const axes = (result.axes ?? []) as Array<{ orient?: string; max?: unknown }>

  return {
    ...result,
    axes: axes.map((axis) => (axis.orient === 'left' ? { ...axis, max: undefined } : axis)),
  } as ISpec
}
