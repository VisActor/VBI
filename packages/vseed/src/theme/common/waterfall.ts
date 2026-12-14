import type { WaterfallColor, WaterfallLeaderLine, WaterfallStackLabel, WaterfallTotal } from 'src/types'
import { getDarkLinearAxis, getLightLinearAxis } from './axes'
import { getDarkColor, getDarkColorScheme, getLightColor, getLightColorScheme } from './color'

export const getLightWaterfallColor = (): WaterfallColor => {
  const colorScheme = getLightColorScheme()
  return {
    ...getLightColor(),
    positiveColor: colorScheme[4],
    negativeColor: colorScheme[7],
  }
}

export const getDarkWaterfallColor = (): WaterfallColor => {
  const colorScheme = getDarkColorScheme()
  return {
    ...getDarkColor(),
    positiveColor: colorScheme[1],
    negativeColor: colorScheme[8],
  }
}

export const getLightWaterfallTotal = (): WaterfallTotal => ({
  enable: true,
  totalColor: getLightColorScheme()[1],
})

export const getDarkWaterfallTotal = (): WaterfallTotal => ({
  enable: true,
  totalColor: getDarkColorScheme()[0],
})

export const getLightWaterfallLeaderLine = (): WaterfallLeaderLine => ({
  enable: true,
  lineColor: getLightLinearAxis().line!.lineColor,
  lineWidth: 1,
  lineDash: [4, 4],
})

export const getDarkWaterfallLeaderLine = (): WaterfallLeaderLine => ({
  enable: true,
  lineColor: getDarkLinearAxis().line!.lineColor,
  lineWidth: 1,
  lineDash: [4, 4],
})

export const getLightWaterfallStackLabel = (): WaterfallStackLabel => ({
  enable: true,
  position: 'withChange',
  valueType: 'change',
  offset: 4,
  labelFontWeight: 400,
  autoFormat: true,
})

export const getDarkWaterfallStackLabel = (): WaterfallStackLabel => ({
  enable: true,
  position: 'withChange',
  valueType: 'change',
  offset: 4,
  labelFontWeight: 400,
  autoFormat: true,
})
