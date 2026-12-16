import type { DatasetColumn } from '@visactor/vquery'
import type { SourceField } from './sourceFields'
import { inferFields } from './sourceFields'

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

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const nextChar = text[index + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentCell += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      currentRow.push(currentCell)
      currentCell = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        index += 1
      }
      currentRow.push(currentCell)
      currentCell = ''
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      continue
    }

    currentCell += char
  }

  currentRow.push(currentCell)
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow)
  }

  if (rows.length > 0 && rows[0][0]) {
    rows[0][0] = rows[0][0].replace(/^\uFEFF/, '')
  }

  return rows
}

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
      .then((csv) => {
        const [headerRow = [], ...dataRows] = parseCsv(csv)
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
