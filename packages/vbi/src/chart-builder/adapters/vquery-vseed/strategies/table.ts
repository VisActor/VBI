import type { Table, TableProfile } from '@visactor/vseed'
import type { DatasetColumn } from '@visactor/vquery'
import { getConnector } from 'src/query-builder/connector'
import { createQueryContext } from 'src/query-builder/execute'
import { queryProfile } from 'src/query-builder/profile'
import { createProfileContextFromQuery } from 'src/query-builder/profile/context'
import type { VBIChartBuildVSeedContext } from 'src/types'
import { query as defaultQuery } from '../query'
import type { DefaultVBIQueryDSL, DefaultVBISeedDSL } from '../types'
import { assembleBaseVSeed, executeSeedQuery } from './base'
import type { ChartVSeedStrategy } from './types'

const DEFAULT_TABLE_PROFILE_OPTIONS = {
  bins: { maxBins: 12, discreteMax: 20 },
  topK: 3,
  emptyString: 'missing' as const,
}

const isDefaultQueryAdapter = (context: VBIChartBuildVSeedContext<DefaultVBIQueryDSL, DefaultVBISeedDSL>): boolean =>
  (context.builder.adapters?.query ?? defaultQuery) === defaultQuery

export const buildTableVSeed: ChartVSeedStrategy = async (context) => {
  const { vbiDSL, queryDSL, options } = context
  if (!isDefaultQueryAdapter(context) || queryDSL.select.length === 0) {
    const queryResult = await executeSeedQuery(context)
    return assembleBaseVSeed(vbiDSL, queryResult.dataset)
  }

  const queryContext = await createQueryContext(vbiDSL.connectorId, getConnector, options.signal)
  const queryResult = await queryContext.query(queryDSL)
  const baseSeed = assembleBaseVSeed(vbiDSL, queryResult.dataset)

  if (queryResult.dataset.length === 0) {
    return baseSeed
  }

  let profile: TableProfile | undefined
  try {
    const profileContext = await createProfileContextFromQuery(
      queryDSL,
      { schema: queryContext.schema as DatasetColumn[], query: queryContext.query },
      options.signal,
    )
    profile = await queryProfile(profileContext, {
      ...DEFAULT_TABLE_PROFILE_OPTIONS,
      signal: options.signal,
    })
  } catch (error) {
    if (options.signal?.aborted) {
      throw error
    }
    return baseSeed
  }

  return {
    ...baseSeed,
    profile,
  } as Table
}
