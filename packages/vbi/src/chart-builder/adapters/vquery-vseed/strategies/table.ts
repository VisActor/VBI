import { ChartTypeEnum, type Table } from '@visactor/vseed'
import { queryProfile } from 'src/query-builder/profile'
import { createProfileContextFromQuery } from 'src/query-builder/profile/context'
import type { VSeedChartStrategy } from './types'

const TABLE_PROFILE_OPTIONS = {
  bins: { maxBins: 12, discreteMax: 20 },
  topK: 3,
  emptyString: 'missing' as const,
}

export const tableVSeedStrategy: VSeedChartStrategy<Table> = {
  chartTypes: [ChartTypeEnum.Table],
  async enrich(seed, { queryDSL, queryContext, options }) {
    if (!queryContext || queryDSL.select.length === 0 || seed.dataset.length === 0) {
      return seed
    }

    try {
      const profileContext = await createProfileContextFromQuery(queryDSL, queryContext, options.signal)
      const profile = await queryProfile(profileContext, {
        ...TABLE_PROFILE_OPTIONS,
        signal: options.signal,
      })
      return { ...seed, profile }
    } catch (error) {
      if (options.signal?.aborted) {
        throw error
      }
      return seed
    }
  },
}
