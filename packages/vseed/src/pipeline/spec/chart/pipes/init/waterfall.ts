import type { IWaterfallChartSpec } from '@visactor/vchart'
import { intl } from 'src/i18n'
import type { AdvancedVSeed, VChartSpecPipe, VSeed, WaterfallConfig } from 'src/types'
import { isLinearColor } from '../color/colorAdapter'

// VChart 2.1.7 automatically runs waterfallFillTotal whenever spec.total is undefined or type === 'end'.
// Passing a non-existent field tag is the only declarative way to disable the synthetic end-total bar.
export const NO_WATERFALL_TOTAL_TAG_FIELD = '__vseed_waterfall_no_total__'

export const isSemanticWaterfall = (advancedVSeed: AdvancedVSeed, vseed: VSeed): boolean => {
  const colorItems = advancedVSeed.datasetReshapeInfo[0].unfoldInfo.colorItems
  return !isLinearColor(advancedVSeed, vseed) && colorItems.length <= 1
}

export const getWaterfallTotalText = (config?: WaterfallConfig): string => {
  return config?.total?.text ?? intl.i18n`总计`
}

export const resolveWaterfallSemanticPalette = (config?: WaterfallConfig) => {
  const increaseText = intl.i18n`增加`
  const decreaseText = intl.i18n`减少`
  const totalText = getWaterfallTotalText(config)
  const colorScheme = config?.color?.colorScheme ?? []
  const positiveColor = config?.color?.positiveColor ?? colorScheme[0]
  const negativeColor = config?.color?.negativeColor ?? colorScheme[1]
  const totalColor = config?.total?.totalColor ?? colorScheme[0]
  const hasTotal = config?.total?.enable !== false || Boolean(config?.total?.tagField)
  const items: Array<{ label: string; id: string; color: string }> = [
    { label: increaseText, id: 'increase', color: positiveColor },
    { label: decreaseText, id: 'decrease', color: negativeColor },
    ...(hasTotal ? [{ label: totalText, id: 'total', color: totalColor }] : []),
  ]
  const semanticColorIdMap = Object.fromEntries(items.map((item) => [item.label, { id: item.id, alias: item.label }]))

  return {
    increaseText,
    decreaseText,
    totalText,
    positiveColor,
    negativeColor,
    totalColor,
    hasTotal,
    items,
    domain: items.map((item) => item.label),
    range: items.map((item) => item.color),
    semanticColorIdMap,
    seriesFieldName: {
      increase: increaseText,
      decrease: decreaseText,
      total: totalText,
    },
  }
}

export const initWaterfall: VChartSpecPipe = (spec, context) => {
  const result = { ...spec } as IWaterfallChartSpec
  const { advancedVSeed, vseed } = context
  const { datasetReshapeInfo, chartType } = advancedVSeed
  const { unfoldInfo, foldInfo } = datasetReshapeInfo[0]
  const config = advancedVSeed.config[chartType] as WaterfallConfig

  result.type = 'waterfall'
  result.direction = 'vertical'
  result.xField = unfoldInfo.encodingX
  result.yField = foldInfo.measureValue
  if (!isSemanticWaterfall(advancedVSeed, vseed)) {
    result.seriesField = unfoldInfo.encodingColorId
  }

  result.calculationMode = config.calculationMode ?? 'increase'

  const totalConfig = config.total
  const totalText = getWaterfallTotalText(config)
  if (totalConfig?.tagField) {
    result.total = {
      type: 'field',
      tagField: totalConfig.tagField,
      valueField: totalConfig.valueField as string | undefined,
      startField: totalConfig.startField as string | undefined,
      collectCountField: totalConfig.collectCountField as string | undefined,
      text: totalText,
    }
  } else if (totalConfig?.enable === false) {
    result.total = {
      type: 'field',
      tagField: NO_WATERFALL_TOTAL_TAG_FIELD,
    }
  } else {
    result.total = {
      type: 'end',
      text: totalText,
    }
  }

  result.padding = 0
  result.region = [{ clip: true }]
  result.animation = true

  return result
}
