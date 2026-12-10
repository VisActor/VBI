import type { Dimension, Measure } from '@visactor/vseed'
import { DimensionsBuilder, MeasuresBuilder } from 'src/chart-builder/features'
import type { VBIChartSeedBuilder, VBIMeasureFormat } from 'src/types'
import { query } from './query'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from './types'

const toSeedMeasure = (item: {
  id: string
  alias: string
  encoding?: Measure['encoding']
  format?: VBIMeasureFormat
}): Measure => {
  const nextMeasure: Measure = {
    id: item.id,
    alias: item.alias,
  }

  if (item.encoding) {
    nextMeasure.encoding = item.encoding
  }

  if (item.format) {
    if ('autoFormat' in item.format && item.format.autoFormat === true) {
      nextMeasure.autoFormat = true
    } else {
      nextMeasure.autoFormat = false
      nextMeasure.numFormat = Object.fromEntries(Object.entries(item.format).filter(([key]) => key !== 'autoFormat'))
    }
  }

  return nextMeasure
}

export const buildVSeedDSL: VBIChartSeedBuilder<DefaultVBIQueryDSL, DefaultVBISeedDSL> = async (context) => {
  const { vbiDSL, builder } = context
  const queryResult = await (builder.adapters?.query ?? query)(context)
  const measures = vbiDSL.measures
    .filter((measure) => MeasuresBuilder.isMeasureNode(measure))
    .map<Measure>((measure) => toSeedMeasure(measure))
  measures.push(...(vbiDSL.calculations ?? []).map((calculation) => toSeedMeasure(calculation)))
  const dimensions = vbiDSL.dimensions
    .filter((dimension) => DimensionsBuilder.isDimensionNode(dimension))
    .map<Dimension>((dimension) => {
      const nextDimension: Dimension = {
        id: dimension.id,
        alias: dimension.alias,
      }

      if (dimension.encoding) {
        nextDimension.encoding = dimension.encoding
      }

      return nextDimension
    })

  return {
    chartType: vbiDSL.chartType,
    dataset: queryResult.dataset,
    dimensions,
    measures,
    theme: vbiDSL.theme,
    locale: vbiDSL.locale,
  } as DefaultVBISeedDSL
}
