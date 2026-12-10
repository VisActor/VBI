import { Dataset } from './dataset/dataset'
import {
  VQueryError,
  type DatasetColumn,
  type LoadDatasetOptions,
  type QueryAdapter,
  type RawDatasetSource,
  type StorageAdapter,
  type ValidateExpressionOptions,
} from './types'
import { DatasetSourceBuilder } from './dataset/source/builder'
import { parseNumericExpression } from './sql/numericExpression'

export class VQuery {
  protected queryAdapter: QueryAdapter
  protected storageAdapter: StorageAdapter
  private isInitialized: boolean = false

  constructor(queryAdapter: QueryAdapter, storageAdapter: StorageAdapter) {
    this.queryAdapter = queryAdapter
    this.storageAdapter = storageAdapter
  }

  /** Validate a numeric expression without querying data; invalid syntax, bindings or columns throw. */
  public static validateExpression(expr: string, options: ValidateExpressionOptions = {}): void {
    parseNumericExpression(expr, options.parameters, options.columns, options.columns !== undefined)
  }

  private async checkInitialized() {
    if (!this.isInitialized) {
      await this.queryAdapter.open()
      await this.storageAdapter.open()
      this.isInitialized = true
    }
  }

  private async checkDatasetExists(datasetId: string) {
    if (!(await this.hasDataset(datasetId))) {
      throw new VQueryError(`dataset ${datasetId} not exists, please create it first`, { code: 'DATASET_NOT_FOUND' })
    }
  }

  public async createDataset(
    datasetId: string,
    columns: DatasetColumn[] = [],
    rawDatasetSource?: RawDatasetSource,
    options?: LoadDatasetOptions,
  ) {
    options?.signal?.throwIfAborted()
    await this.checkInitialized()

    const datasetSource = rawDatasetSource
      ? await DatasetSourceBuilder.from(rawDatasetSource).build(options)
      : undefined

    if (await this.hasDataset(datasetId)) {
      throw new VQueryError(`dataset ${datasetId} already exists`, { code: 'DATASET_ALREADY_EXISTS' })
    }

    const datasetSchema = { datasetId, datasetAlias: datasetId, columns }
    await this.storageAdapter.writeDataset(datasetId, datasetSchema, datasetSource)
  }

  public async updateDatasetSource(
    datasetId: string,
    columns: DatasetColumn[] = [],
    rawDatasetSource?: RawDatasetSource,
    options?: LoadDatasetOptions,
  ) {
    options?.signal?.throwIfAborted()
    await this.checkInitialized()
    await this.checkDatasetExists(datasetId)

    const datasetSource = rawDatasetSource
      ? await DatasetSourceBuilder.from(rawDatasetSource).build(options)
      : undefined

    const datasetSchema = { datasetId, datasetAlias: datasetId, columns }
    await this.storageAdapter.writeDataset(datasetId, datasetSchema, datasetSource)
  }

  public async dropDataset(datasetId: string) {
    await this.checkInitialized()
    await this.checkDatasetExists(datasetId)
    await this.storageAdapter.deleteDataset(datasetId)
  }

  public async connectDataset(
    datasetId: string,
    temporaryColumns?: DatasetColumn[],
    temporaryRawDatasetSource?: RawDatasetSource,
    options?: LoadDatasetOptions,
  ): Promise<Dataset> {
    options?.signal?.throwIfAborted()
    await this.checkInitialized()
    await this.checkDatasetExists(datasetId)

    const dataset = new Dataset(this.queryAdapter, this.storageAdapter, datasetId)
    const temporaryDatasetSource = temporaryRawDatasetSource
      ? await DatasetSourceBuilder.from(temporaryRawDatasetSource).build(options)
      : undefined

    await dataset.init(temporaryColumns, temporaryDatasetSource, options)
    return dataset
  }

  public async hasDataset(datasetId: string) {
    await this.checkInitialized()
    const datasets = await this.storageAdapter.listDatasets()
    return datasets.some((item) => item.datasetId === datasetId)
  }

  public async listDatasets() {
    await this.checkInitialized()
    return this.storageAdapter.listDatasets()
  }

  public async close() {
    await this.checkInitialized()
    await this.queryAdapter.close()
    await this.storageAdapter.close()
  }
}
