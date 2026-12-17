import type { DatasetColumn } from '@visactor/vquery'
import type { Dimension, Measure } from '@visactor/vseed'
import { DimensionsBuilder, MeasuresBuilder } from 'src/chart-builder/features'
import { getConnector } from 'src/query-builder/connector'
import { createQueryContext } from 'src/query-builder/execute'
import type { QueryExecutionContext } from 'src/query-builder/profile/context'
import type { VBIChartBuildVSeedContext, VBIChartDSL, VBIChartSeedBuilder, VBIMeasureFormat } from 'src/types'
import { query as defaultQuery } from './query'
import { findVSeedStrategy } from './strategies'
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

const assembleBaseVSeed = (vbiDSL: VBIChartDSL, dataset: Record<string, unknown>[]): DefaultVBISeedDSL => {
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

const executeChartQuery = async (
  context: VBIChartBuildVSeedContext<DefaultVBIQueryDSL, DefaultVBISeedDSL>,
): Promise<{ dataset: Record<string, unknown>[]; queryContext?: QueryExecutionContext }> => {
  const queryExecutor = context.builder.adapters?.query ?? defaultQuery
  if (queryExecutor !== defaultQuery) {
    const result = await queryExecutor(context)
    return { dataset: result.dataset }
  }

  const resolved = await createQueryContext(context.vbiDSL.connectorId, getConnector, context.options.signal)
  const result = await resolved.query(context.queryDSL)
  return {
    dataset: result.dataset,
    queryContext: { schema: resolved.schema as DatasetColumn[], query: resolved.query },
  }
}

export const buildVSeedDSL: VBIChartSeedBuilder<DefaultVBIQueryDSL, DefaultVBISeedDSL> = async (context) => {
  const { dataset, queryContext } = await executeChartQuery(context)
  const baseSeed = assembleBaseVSeed(context.vbiDSL, dataset)
  const strategy = findVSeedStrategy(context.vbiDSL.chartType)

  if (!strategy) {
    return baseSeed
  }

  return strategy.enrich(baseSeed, { ...context, queryContext })
}
