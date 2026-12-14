import type { IWaterfallChartSpec } from '@visactor/vchart'
import type { VChartSpecPipe, WaterfallConfig } from 'src/types'
import { isSemanticWaterfall, resolveWaterfallSemanticPalette } from '../init/waterfall'
import { color, createSpecifiedForColorMapping } from './color'
import { linearColor } from './linearColor'

const withWaterfallSeriesTheme = (spec: IWaterfallChartSpec, config: WaterfallConfig): IWaterfallChartSpec => {
  const palette = resolveWaterfallSemanticPalette(config)
  const existingTheme = (spec.theme as Record<string, unknown> | undefined) ?? {}
  return {
    ...spec,
    theme: {
      ...existingTheme,
      series: {
        waterfall: {
          seriesFieldName: palette.seriesFieldName,
        },
      },
    },
  }
}

export const waterfallColor: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { chartType, datasetReshapeInfo } = advancedVSeed
  const config = advancedVSeed.config[chartType] as WaterfallConfig | undefined

  if (!config?.color) {
    return spec
  }

  const palette = resolveWaterfallSemanticPalette(config)

  if (!isSemanticWaterfall(advancedVSeed, vseed)) {
    const baseSpec = color(spec, context) as IWaterfallChartSpec
    const ordinalColor = baseSpec.color as
      | { type?: string; domain?: string[]; range?: string[]; specified?: Record<string, string> }
      | undefined
    return withWaterfallSeriesTheme(
      {
        ...baseSpec,
        color: {
          ...ordinalColor,
          specified: {
            ...ordinalColor?.specified,
            total: palette.totalColor,
            [palette.totalText]: palette.totalColor,
          },
        } as IWaterfallChartSpec['color'],
      },
      config,
    )
  }

  const colorItems = datasetReshapeInfo[0].unfoldInfo.colorItems
  const specified = createSpecifiedForColorMapping(config.color.colorMapping ?? undefined, palette.semanticColorIdMap, [
    ...palette.domain,
    ...colorItems,
  ])

  return withWaterfallSeriesTheme(
    {
      ...spec,
      color: {
        type: 'ordinal',
        domain: palette.domain,
        range: palette.range,
        ...(specified && Object.keys(specified).length > 0 ? { specified } : {}),
      } as IWaterfallChartSpec['color'],
    } as IWaterfallChartSpec,
    config,
  )
}

export const waterfallLinearColor: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const config = advancedVSeed.config[advancedVSeed.chartType] as WaterfallConfig | undefined

  if (!config?.color) {
    return spec
  }

  const baseSpec = linearColor(spec, context) as IWaterfallChartSpec
  return withWaterfallSeriesTheme(baseSpec, config)
}
