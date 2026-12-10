export type VQueryErrorCode =
  | 'INVALID_QUERY_DSL'
  | 'INVALID_AGGREGATE'
  | 'INVALID_FILTER'
  | 'INVALID_COLUMN_TYPE'
  | 'INVALID_EXPRESSION'
  | 'INVALID_SQL'
  | 'DATASET_NOT_FOUND'
  | 'DATASET_ALREADY_EXISTS'
  | 'DATASET_NOT_LOADED'
  | 'ADAPTER_NOT_OPEN'
  | 'UNSUPPORTED_DATA_SOURCE'

export interface VQueryErrorOptions {
  code: VQueryErrorCode
  column?: string
  cause?: unknown
}

export class VQueryError extends Error {
  public readonly code: VQueryErrorCode
  public readonly column?: string

  constructor(message: string, options: VQueryErrorOptions) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined)
    this.name = 'VQueryError'
    this.code = options.code
    if (options.column !== undefined) {
      this.column = options.column
    }
  }
}
