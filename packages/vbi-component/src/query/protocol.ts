import type { Locale, VSeedDSL } from '@visactor/vseed'

import type { QueryConfig, VBIHavingFilter } from './model'

export interface QueryOptions {
  theme: 'light' | 'dark'
  locale: Locale
  signal?: AbortSignal
}

export interface QueryOutput {
  seed: VSeedDSL
}

export interface FilterValueRequest {
  fieldId: string
  search: string
  aggregate?: VBIHavingFilter['aggregate']
  scope?: Pick<QueryConfig, 'dimensions' | 'whereFilter'>
}

export type FilterValue = string | number

export type SearchFilterValues = (request: FilterValueRequest, signal?: AbortSignal) => Promise<FilterValue[]>

export interface VisualQueryResult {
  output?: QueryOutput
  canvas?: QueryOutput['seed']
  searchFilterValues?: SearchFilterValues
  loadingRows: boolean
  hasFields: boolean
  error?: Error
  retry: () => void
}
