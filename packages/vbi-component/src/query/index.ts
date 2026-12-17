export { parseCsvAsync } from './csvWorker'
export {
  createSupermarketDemoConfig,
  loadSupermarketDataset,
  normalizeCsvRows,
  parseCsv,
  resetSupermarketDatasetCache,
  supermarketSchema,
  type LoadedDataset,
} from './localDataset'
export {
  MAX_CHART_ROWS,
  allowsDetailRows,
  chartBindings,
  chartRowLimit,
  editedChartRowLimit,
  initialConfig,
  pickChartConfig,
  setDetailRows,
  type QueryConfig,
  type SourceField,
  type SourceRows,
} from './model'
export type {
  FilterValue,
  FilterValueRequest,
  QueryOptions,
  QueryOutput,
  SearchFilterValues,
  VisualQueryResult,
} from './protocol'
export { inferFields, schemaToSourceFields, sourceFieldRole } from './sourceFields'
