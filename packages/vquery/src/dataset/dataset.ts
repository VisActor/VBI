import {
  VQueryError,
  type DatasetColumn,
  type DatasetSource,
  type RawDatasetSource,
  type QueryDSL,
  type QueryAdapter,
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

  public async init(temporaryColumns?: DatasetColumn[], temporaryDatasetSource?: DatasetSource) {
    const datasetInfo = await this.storageAdapter.readDataset(this._datasetId)
    if (!datasetInfo) {
      throw new VQueryError(`Dataset ${this._datasetId} not found`, { code: 'DATASET_NOT_FOUND' })
    }

    const columns = temporaryColumns ?? datasetInfo.datasetSchema.columns
    const datasetSource = temporaryDatasetSource ?? datasetInfo.datasetSource

    if (columns.length > 0 && datasetSource) {
      await this.createOrReplaceView(columns, datasetSource)
    }
    this.temporaryColumns = temporaryColumns
  }

  public async createOrReplaceView(columns: DatasetColumn[], datasetSource: DatasetSource) {
    if (!datasetSource) {
      return
    }

    if (!['csv', 'json'].includes(datasetSource.type)) {
      throw new VQueryError(`Unsupported dataSource type: ${datasetSource.type}`, { code: 'UNSUPPORTED_DATA_SOURCE' })
    }
    await this.queryAdapter.loadDataset(this._datasetId, columns, datasetSource)
    this.temporaryColumns = columns
  }

  /**
   * Replace the stored schema/source and reload this connected dataset, preserving its alias.
   * Operations on the connection must be ordered by the caller. If reloading fails, the updated
   * metadata remains stored; call init() to retry. An empty schema follows init() and skips loading.
   */
  public async replaceSource(columns: DatasetColumn[], rawDatasetSource: RawDatasetSource): Promise<void> {
    const datasetInfo = await this.storageAdapter.readDataset(this._datasetId)
    if (!datasetInfo) {
      throw new VQueryError(`Dataset ${this._datasetId} not found`, { code: 'DATASET_NOT_FOUND' })
    }

    const datasetSource = await DatasetSourceBuilder.from(rawDatasetSource).build()
    await this.storageAdapter.writeDataset(this._datasetId, { ...datasetInfo.datasetSchema, columns }, datasetSource)
    await this.init()
  }

  public async query<T extends Record<string, unknown>>(queryDSL: QueryDSL<T>) {
    const columns =
      this.temporaryColumns ?? (await this.storageAdapter.readDataset(this._datasetId))?.datasetSchema.columns
    const sql = convertDSLToDuckDB(queryDSL, this.datasetId, { columns })
    return this.queryBySQL(sql)
  }

  public async queryBySQL(sql: string) {
    const start = performance.now()
    const result = await this.queryAdapter.query(sql)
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
