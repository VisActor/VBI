export type TidyDatum = Record<string, number | string | null | boolean | undefined>
export type RowTuple = readonly unknown[]

export type DatasetSourceType = 'csv' | 'json' | 'rows'

export type DatasetSourceValue = string | ArrayBuffer | Blob | TidyDatum[] | readonly RowTuple[]

export interface DatasetSource {
  type: DatasetSourceType
  blob: Blob
  rows?: readonly TidyDatum[] | readonly RowTuple[]
}

export interface RawDatasetSource {
  type: DatasetSourceType
  rawDataset: DatasetSourceValue
}

export interface LoadDatasetOptions {
  signal?: AbortSignal
  chunkSize?: number
}

export interface QueryExecutionOptions {
  signal?: AbortSignal
}
