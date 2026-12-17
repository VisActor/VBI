import type { DatasetColumn } from '@visactor/vquery'
import { parseCsv, parseCsvAsync } from './csvWorker'
import { chartRowLimit, DEFAULT_CHART_ROWS, initialConfig, type QueryConfig } from './model'
import type { SourceField } from './sourceFields'
import { inferFields } from './sourceFields'

export { parseCsv, parseCsvAsync }

export const supermarketSchema: DatasetColumn[] = [
  { name: 'id', type: 'string' },
  { name: 'order_id', type: 'string' },
  { name: 'order_date', type: 'date' },
  { name: 'delivery_date', type: 'date' },
  { name: 'delivery_method', type: 'string' },
  { name: 'customer_id', type: 'string' },
  { name: 'customer_name', type: 'string' },
  { name: 'customer_type', type: 'string' },
  { name: 'city', type: 'string' },
  { name: 'province', type: 'string' },
  { name: 'country_or_region', type: 'string' },
  { name: 'area', type: 'string' },
  { name: 'product_id', type: 'string' },
  { name: 'product_type', type: 'string' },
  { name: 'product_sub_type', type: 'string' },
  { name: 'product_name', type: 'string' },
  { name: 'sales', type: 'number' },
  { name: 'amount', type: 'number' },
  { name: 'discount', type: 'number' },
  { name: 'profit', type: 'number' },
]

export interface LoadedDataset {
  columns: string[]
  rows: (string | number | null)[][]
  fields: SourceField[]
  schema: DatasetColumn[]
}

export function normalizeCsvRows(headers: string[], rawRows: string[][], schema: DatasetColumn[]): LoadedDataset {
  const columns = schema.map((col, index) => col.name || headers[index] || `col_${index}`)
  const rows = rawRows
    .map((values) =>
      columns.map((_name, index) => {
        const rawValue = values[index]?.trim() ?? ''
        const fieldType = schema[index]?.type ?? 'string'
        if (fieldType === 'date') {
          const parts = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(rawValue)
          if (parts) {
            return `${parts[1]}-${parts[2].padStart(2, '0')}-${parts[3].padStart(2, '0')}`
          }
          return rawValue || null
        }
        if (fieldType === 'number') {
          if (rawValue === '') return null
          const num = Number(rawValue)
          return Number.isFinite(num) ? num : null
        }
        return rawValue
      }),
    )
    .filter((row) => row.some((value) => value !== '' && value !== null))

  const fields = inferFields(
    columns,
    rows,
    schema.map((col) => col.type),
    true,
  )
  return { columns, rows, fields, schema }
}

const DEMO_URLS = ['/VBI/dataset/supermarket.csv', 'https://visactor.github.io/VBI/dataset/supermarket.csv']

let demoDatasetPromise: Promise<LoadedDataset> | null = null

async function fetchSupermarketCsv(): Promise<string> {
  let lastError: unknown
  for (const url of DEMO_URLS) {
    try {
      const response = await fetch(url)
      if (response.ok) {
        return await response.text()
      }
      lastError = new Error(`HTTP ${response.status} (${url})`)
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Failed to load supermarket dataset')
}

export function loadSupermarketDataset(): Promise<LoadedDataset> {
  if (!demoDatasetPromise) {
    demoDatasetPromise = fetchSupermarketCsv()
      .then(async (csv) => {
        const [headerRow = [], ...dataRows] = await parseCsvAsync(csv)
        const trimmedHeaders = headerRow.map((h) => h.trim())
        const schema =
          supermarketSchema.length === trimmedHeaders.length
            ? supermarketSchema
            : inferFields(trimmedHeaders, dataRows).map((f) => ({ name: f.name, type: f.type }))
        return normalizeCsvRows(trimmedHeaders, dataRows, schema)
      })
      .catch((error) => {
        demoDatasetPromise = null
        throw error
      })
  }
  return demoDatasetPromise
}

export function createSupermarketDemoConfig(fields: SourceField[], limit = DEFAULT_CHART_ROWS): QueryConfig {
  const byId = new Map(fields.map((field) => [field.id, field]))
  const area = byId.get('area')
  const productType = byId.get('product_type')
  const customerType = byId.get('customer_type')
  const deliveryMethod = byId.get('delivery_method')
  const discount = byId.get('discount')
  const sales = byId.get('sales')
  const profit = byId.get('profit')
  if (!area || !productType || !customerType || !deliveryMethod || !discount || !sales || !profit) {
    return initialConfig(fields, [], limit)
  }
  return {
    chartType: 'columnParallel',
    queryMode: 'aggregate',
    limit: chartRowLimit(limit),
    dimensions: [
      { id: 'd0', field: area.id, alias: area.name, encoding: 'xAxis' },
      { id: 'd1', field: productType.id, alias: productType.name, encoding: 'color' },
    ],
    measures: [{ id: 'm0', field: sales.id, alias: sales.name, encoding: 'yAxis', aggregate: { func: 'sum' } }],
    calculations: [],
    whereFilter: {
      id: 'where',
      op: 'and',
      conditions: [
        { id: 'wf_demo_customer', field: customerType.id, op: 'in', value: ['公司', '消费者'] },
        {
          id: 'wg_demo_priority',
          op: 'or',
          conditions: [
            { id: 'wf_demo_delivery', field: deliveryMethod.id, op: 'in', value: ['当日', '一级'] },
            { id: 'wf_demo_sales', field: sales.id, op: '>', value: 1000 },
          ],
        },
        { id: 'wf_demo_discount', field: discount.id, op: '<=', value: 0.2 },
      ],
    },
    havingFilter: {
      id: 'having',
      op: 'and',
      conditions: [
        { id: 'hf_demo_sales', field: sales.id, aggregate: { func: 'sum' }, op: '>', value: 200000 },
        { id: 'hf_demo_profit', field: profit.id, aggregate: { func: 'sum' }, op: '>', value: 50000 },
      ],
    },
  }
}

export function resetSupermarketDatasetCache() {
  demoDatasetPromise = null
}
