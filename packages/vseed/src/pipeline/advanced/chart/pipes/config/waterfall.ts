import { pick } from 'remeda'
import { replaceNullToUndefined } from 'src/pipeline/utils'
import type { AdvancedPipe, AdvancedVSeed, Config } from 'src/types'

export const waterfallConfig: AdvancedPipe = (advancedVSeed, context) => {
  const { vseed } = context
  const { chartType } = vseed
  const pickedConfig = pick(vseed, [
    'backgroundColor',
    'color',
    'total',
    'leaderLine',
    'stackLabel',
    'calculationMode',
    'label',
    'legend',
    'regionPadding',
    'tooltip',
    'xAxis',
    'yAxis',
    'crosshairRect',
    'cornerRadius',
    'stackCornerRadius',
    'barMaxWidth',
    'brush',
    'dimensionLinkage',
    'animation',
  ]) as Config['waterfall']

  return {
    ...advancedVSeed,
    config: {
      ...advancedVSeed.config,
      [chartType]: {
        ...replaceNullToUndefined(pickedConfig),
      },
    },
  } as AdvancedVSeed
}
