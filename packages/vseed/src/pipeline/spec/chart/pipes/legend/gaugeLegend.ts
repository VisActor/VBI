import type { PivotChartSpecPipe, VChartSpecPipe } from 'src/types'
import { hasExplicitGaugeSegments } from '../dataset/datasetGauge'
import { GAUGE_SERIES_ID } from '../init/gauge'
import { colorLegend } from './colorLegend'
import { discreteLegend } from './discreteLegend'
import { pivotColorLegend } from './pivotColorLegend'
import { pivotDiscreteLegend } from './pivotDiscreteLegend'

export const gaugeDiscreteLegend: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const colorItems = advancedVSeed.datasetReshapeInfo[0]?.unfoldInfo?.colorItems ?? []
  if (hasExplicitGaugeSegments(advancedVSeed) || colorItems.length <= 1) {
    return spec
  }
  const nextSpec = discreteLegend(spec, context)
  if (nextSpec.legends && !Array.isArray(nextSpec.legends)) {
    return {
      ...nextSpec,
      legends: {
        ...nextSpec.legends,
        seriesId: [GAUGE_SERIES_ID],
      },
    }
  }
  return nextSpec
}

export const gaugeColorLegend: VChartSpecPipe = (spec, context) => {
  if (hasExplicitGaugeSegments(context.advancedVSeed)) {
    return spec
  }
  return colorLegend(spec, context)
}

export const pivotGaugeDiscreteLegend: PivotChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const colorItems = advancedVSeed.datasetReshapeInfo[0]?.unfoldInfo?.colorItems ?? []
  if (hasExplicitGaugeSegments(advancedVSeed) || colorItems.length <= 1) {
    return spec
  }
  return pivotDiscreteLegend(spec, context)
}

export const pivotGaugeColorLegend: PivotChartSpecPipe = (spec, context) => {
  if (hasExplicitGaugeSegments(context.advancedVSeed)) {
    return spec
  }
  return pivotColorLegend(spec, context)
}
