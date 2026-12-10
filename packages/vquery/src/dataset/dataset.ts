import {
  VQueryError,
  type DatasetColumn,
  type DatasetSource,
  type LoadDatasetOptions,
  type QueryAdapter,
  type QueryDSL,
  type QueryExecutionOptions,
  type RawDatasetSource,
  type StorageAdapter,
} from '../types'
import { convertDSLToDuckDB } from '../sql/compiler'
import { DatasetSourceBuilder } from './source/builder'

export class Dataset {
  private queryAdapter: QueryAdapter
  private storageAdapter: StorageAdapter
  private _datasetId: string
  private temporaryColumns?: DatasetColumn[]

  constructor(queryAdapter: QueryAdapter, storageAdapter: StorageAdapter, datasetId: string) {
    this.queryAdapter = queryAdapter
    this.storageAdapter = storageAdapter
    this._datasetId = datasetId
  }

  public async init(
    temporaryColumns?: DatasetColumn[],
    temporaryDatasetSource?: DatasetSource,
    options?: LoadDatasetOptions,
  ) {
    options?.signal?.throwIfAborted()
    const datasetInfo = await this.storageAdapter.readDataset(this._datasetId)
    if (!datasetInfo) {
      throw new VQueryError(`Dataset ${this._datasetId} not found`, { code: 'DATASET_NOT_FOUND' })
    }

    const columns = temporaryColumns ?? datasetInfo.datasetSchema.columns
    const datasetSource = temporaryDatasetSource ?? datasetInfo.datasetSource

    if (columns.length > 0 && datasetSource) {
      await this.createOrReplaceView(columns, datasetSource, options)
    }
    this.temporaryColumns = temporaryColumns
  }

  public async createOrReplaceView(
    columns: DatasetColumn[],
    datasetSource: DatasetSource,
    options?: LoadDatasetOptions,
  ) {
    if (!datasetSource) {
      return
    }

    if (!['csv', 'json', 'rows'].includes(datasetSource.type)) {
      throw new VQueryError(`Unsupported dataSource type: ${datasetSource.type}`, { code: 'UNSUPPORTED_DATA_SOURCE' })
    }
    if (options !== undefined) {
      await this.queryAdapter.loadDataset(this._datasetId, columns, datasetSource, options)
    } else {
      await this.queryAdapter.loadDataset(this._datasetId, columns, datasetSource)
    }
    this.temporaryColumns = columns
  }

  /**
   * Replace the stored schema/source and reload this connected dataset, preserving its alias.
   * Operations on the connection must be ordered by the caller. If reloading fails, the updated
   * metadata remains stored; call init() to retry. An empty schema follows init() and skips loading.
   */
  public async replaceSource(
    columns: DatasetColumn[],
    rawDatasetSource: RawDatasetSource,
    options?: LoadDatasetOptions,
  ): Promise<void> {
    options?.signal?.throwIfAborted()
    const datasetInfo = await this.storageAdapter.readDataset(this._datasetId)
    if (!datasetInfo) {
      throw new VQueryError(`Dataset ${this._datasetId} not found`, { code: 'DATASET_NOT_FOUND' })
    }

    const datasetSource = await DatasetSourceBuilder.from(rawDatasetSource).build(options)
    await this.storageAdapter.writeDataset(this._datasetId, { ...datasetInfo.datasetSchema, columns }, datasetSource)
    await this.init(undefined, undefined, options)
  }

  public async query<T extends Record<string, unknown>>(queryDSL: QueryDSL<T>, options?: QueryExecutionOptions) {
    options?.signal?.throwIfAborted()
    const columns =
      this.temporaryColumns ?? (await this.storageAdapter.readDataset(this._datasetId))?.datasetSchema.columns
    const sql = convertDSLToDuckDB(queryDSL, this.datasetId, { columns })
    return this.queryBySQL(sql, options)
  }

  public async queryBySQL(sql: string, options?: QueryExecutionOptions) {
    options?.signal?.throwIfAborted()
    const start = performance.now()
    const result =
      options !== undefined ? await this.queryAdapter.query(sql, options) : await this.queryAdapter.query(sql)
    const end = performance.now()

    return {
      ...result,
      performance: {
        startAt: start.toFixed(3),
        endAt: end.toFixed(3),
        duration: end - start,
      },
    }
  }

  public async disconnect() {
    await this.queryAdapter.dropDataset(this._datasetId)
  }

  get datasetId() {
    return this._datasetId
  }
}
