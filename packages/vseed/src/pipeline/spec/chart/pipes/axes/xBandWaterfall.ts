import type { ISpec } from '@visactor/vchart'
import type { VChartSpecPipe, WaterfallConfig } from 'src/types'
import { getWaterfallTotalText } from '../init/waterfall'
import { xBand } from './xBand'

export const xBandWaterfall: VChartSpecPipe = (spec, context) => {
  const result = xBand(spec, context) as ISpec
  const { advancedVSeed } = context
  const config = advancedVSeed.config?.[advancedVSeed.chartType] as WaterfallConfig | undefined
  const totalText = getWaterfallTotalText(config)
  const axes = (result.axes ?? []) as Array<{
    orient?: string
    label?: { formatMethod?: (value: string | number) => string | string[] }
  }>

  return {
    ...result,
    axes: axes.map((axis) => {
      if (axis.orient !== 'bottom' || typeof axis.label?.formatMethod !== 'function') {
        return axis
      }
      const baseFormatMethod = axis.label.formatMethod
      return {
        ...axis,
        label: {
          ...axis.label,
          formatMethod: (value: string | number) => (String(value) === totalText ? totalText : baseFormatMethod(value)),
        },
      }
    }),
  } as ISpec
}
