import type { PivotChartConstructorOptions } from '@visactor/vtable'
import type { PivotChartSpecPipe, WaterfallConfig } from 'src/types'
import { createSpecifiedForColorMapping } from '../color/color'
import { isSemanticWaterfall, resolveWaterfallSemanticPalette } from '../init/waterfall'
import { pivotDiscreteLegend } from './pivotDiscreteLegend'

export const pivotWaterfallDiscreteLegend: PivotChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const baseResult = pivotDiscreteLegend(spec, context) as PivotChartConstructorOptions
  if (!isSemanticWaterfall(advancedVSeed, vseed)) {
    return baseResult
  }

  const baseLegends = baseResult.legends as
    | {
        data?: unknown[]
        item?: {
          label?: Record<string, unknown>
        }
      }
    | unknown[]
    | undefined

  if (!baseLegends || Array.isArray(baseLegends)) {
    return baseResult
  }

  const config = advancedVSeed.config[advancedVSeed.chartType] as WaterfallConfig
  const palette = resolveWaterfallSemanticPalette(config)
  const border = config.legend?.border
  const specified = createSpecifiedForColorMapping(
    config.color!.colorMapping ?? undefined,
    palette.semanticColorIdMap,
    palette.domain,
  )

  return {
    ...baseResult,
    legends: {
      ...baseLegends,
      data: palette.items.map((item) => {
        const fill = specified?.[item.label] ?? item.color
        return {
          label: item.label,
          shape: {
            outerBorder: border
              ? {
                  stroke: fill,
                  distance: 3,
                  lineWidth: 1,
                }
              : undefined,
            fill,
          },
        }
      }),
      item: {
        ...baseLegends.item,
        label: {
          ...baseLegends.item?.label,
          formatMethod: (text: string) => text,
        },
      },
    },
  } as Partial<PivotChartConstructorOptions>
}
