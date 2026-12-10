import { isUrl } from './url'
import {
  VQueryError,
  type DatasetSource,
  type DatasetSourceType,
  type DatasetSourceValue,
  type LoadDatasetOptions,
  type RawDatasetSource,
  type RowTuple,
  type TidyDatum,
} from '../../types'

const MIME_TYPES: Record<DatasetSourceType, string> = {
  csv: 'text/csv',
  json: 'application/json',
  rows: 'application/json',
}

const isRecordArray = (value: unknown[]): value is TidyDatum[] =>
  value.every((item) => typeof item === 'object' && item !== null && !Array.isArray(item))

const createLazySource = (type: 'json' | 'rows', rows: readonly TidyDatum[] | readonly RowTuple[]): DatasetSource => {
  let cachedBlob: Blob | undefined
  return {
    type,
    rows,
    get blob() {
      cachedBlob ??= new Blob([JSON.stringify(rows)], { type: MIME_TYPES[type] })
      return cachedBlob
    },
  }
}

export class DatasetSourceBuilder {
  private type: DatasetSourceType
  private value: DatasetSourceValue

  constructor(raw: RawDatasetSource) {
    this.type = raw.type
    this.value = raw.rawDataset
  }

  public static from(raw: RawDatasetSource): DatasetSourceBuilder {
    return new DatasetSourceBuilder(raw)
  }

  public async build(options?: LoadDatasetOptions): Promise<DatasetSource> {
    options?.signal?.throwIfAborted()

    if (this.type === 'rows') {
      if (!Array.isArray(this.value) || !this.value.every(Array.isArray)) {
        throw new VQueryError('Rows dataset must be a 2D array', { code: 'UNSUPPORTED_DATA_SOURCE' })
      }
      return createLazySource('rows', this.value as unknown as readonly RowTuple[])
    }

    if (this.type === 'json' && Array.isArray(this.value) && isRecordArray(this.value)) {
      return createLazySource('json', this.value)
    }

    const blob = await this.convertToBlob(this.type, this.value, options)

    return {
      type: this.type,
      blob: blob,
    }
  }

  /**
   * Convert different types of data to Blob
   */
  private async convertToBlob(
    type: DatasetSourceType,
    value: DatasetSourceValue,
    options?: LoadDatasetOptions,
  ): Promise<Blob> {
    if (value instanceof Blob) {
      return value
    }

    if (typeof value === 'string' && isUrl(value)) {
      const response = options?.signal ? await fetch(value, { signal: options.signal }) : await fetch(value)
      const blob = await response.blob()
      options?.signal?.throwIfAborted()
      return blob
    }

    const mimeType = MIME_TYPES[type]

    if (value instanceof ArrayBuffer) {
      return new Blob([value], { type: mimeType })
    }

    // For TidyDatum[] or other objects, we stringify.
    // For strings, we use as is (fixing the issue where strings were double-stringified in original code).
    const content = typeof value === 'object' ? JSON.stringify(value) : String(value)

    return new Blob([content], { type: mimeType })
  }
}
