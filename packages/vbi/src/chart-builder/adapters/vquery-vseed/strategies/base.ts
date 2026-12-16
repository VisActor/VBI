import type { Dimension, Measure } from '@visactor/vseed'
import { DimensionsBuilder, MeasuresBuilder } from 'src/chart-builder/features'
import type { VBIChartBuildVSeedContext, VBIChartDSL, VBIMeasureFormat } from 'src/types'
import { query } from '../query'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from '../types'
import type { ChartVSeedStrategy } from './types'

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

export const executeSeedQuery = (context: VBIChartBuildVSeedContext<DefaultVBIQueryDSL, DefaultVBISeedDSL>) =>
  (context.builder.adapters?.query ?? query)(context)

export const assembleBaseVSeed = (vbiDSL: VBIChartDSL, dataset: Record<string, unknown>[]): DefaultVBISeedDSL => {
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
    dataset,
    dimensions,
    measures,
    theme: vbiDSL.theme,
    locale: vbiDSL.locale,
  } as DefaultVBISeedDSL
}

export const buildBaseVSeed: ChartVSeedStrategy = async (context) => {
  const queryResult = await executeSeedQuery(context)
  return assembleBaseVSeed(context.vbiDSL, queryResult.dataset)
}
