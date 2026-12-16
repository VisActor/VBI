import type { DatasetColumn } from '@visactor/vquery'
import { parseCsv, parseCsvAsync } from './csvWorker'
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

export function resetSupermarketDatasetCache() {
  demoDatasetPromise = null
}
