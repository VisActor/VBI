import {
  VQueryError,
  type DatasetColumn,
  type DatasetSource,
  type LoadDatasetOptions,
  type RowTuple,
} from '../../types'
import type { DataRow } from '../types'

const DEFAULT_CHUNK_SIZE = 4096

const yieldToMain = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

const castValue = (value: unknown, column: DatasetColumn): unknown => {
  if (value === null || value === undefined || (value === '' && column.type !== 'string')) return null
  if (column.type === 'number') {
    const number = Number(value)
    return Number.isNaN(number) ? null : number
  }
  return typeof value === 'string' ? value : String(value)
}

const mapRecordRow = (row: DataRow, columns: DatasetColumn[]): DataRow => {
  const shaped: DataRow = {}
  for (let i = 0; i < columns.length; i += 1) {
    const column = columns[i]
    shaped[column.name] = castValue(row[column.name], column)
  }
  return shaped
}

const mapTupleRow = (row: RowTuple, columns: DatasetColumn[]): DataRow => {
  const shaped: DataRow = {}
  for (let i = 0; i < columns.length; i += 1) {
    const column = columns[i]
    shaped[column.name] = castValue(row[i], column)
  }
  return shaped
}

const assertRowTuples = (value: unknown): readonly RowTuple[] => {
  if (!Array.isArray(value) || !value.every(Array.isArray)) {
    throw new VQueryError('Rows dataset must be a 2D array', { code: 'UNSUPPORTED_DATA_SOURCE' })
  }
  return value as readonly RowTuple[]
}

const shapeChunked = async <T>(
  rows: readonly T[],
  mapRow: (row: T) => DataRow,
  options?: LoadDatasetOptions,
): Promise<DataRow[]> => {
  const chunkSize =
    typeof options?.chunkSize === 'number' && Number.isFinite(options.chunkSize) && options.chunkSize >= 1
      ? Math.floor(options.chunkSize)
      : DEFAULT_CHUNK_SIZE
  const signal = options?.signal
  const result = new Array<DataRow>(rows.length)
  for (let start = 0; start < rows.length; start += chunkSize) {
    signal?.throwIfAborted()
    const end = Math.min(start + chunkSize, rows.length)
    for (let i = start; i < end; i += 1) {
      result[i] = mapRow(rows[i])
    }
    if (end < rows.length) {
      await yieldToMain()
    }
  }
  signal?.throwIfAborted()
  return result
}

const shapeRows = async (
  rows: readonly DataRow[],
  columns: DatasetColumn[],
  options?: LoadDatasetOptions,
): Promise<DataRow[]> => {
  if (columns.length === 0) return [...rows]
  return shapeChunked(rows, (row) => mapRecordRow(row, columns), options)
}

const parseCsvRows = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        value += character
      }
      continue
    }
    if (character === '"') quoted = true
    else if (character === ',') {
      row.push(value)
      value = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(value)
      rows.push(row)
      row = []
      value = ''
    } else value += character
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value)
    rows.push(row)
  }
  return rows
}

const parseCsv = (text: string): DataRow[] => {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ''))
  const headers = rows.shift() ?? []
  return rows
    .filter((row) => row.some((value) => value.length > 0))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ''])))
}

const parseJson = (text: string): DataRow[] => {
  const source = text.trim()
  if (!source) return []
  try {
    const value: unknown = JSON.parse(source)
    if (Array.isArray(value)) return value as DataRow[]
    if (value && typeof value === 'object') return [value as DataRow]
  } catch {
    return source
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line) as DataRow)
  }
  throw new VQueryError('JSON dataset must contain an object or an array of objects', {
    code: 'UNSUPPORTED_DATA_SOURCE',
  })
}

export const loadRows = async (
  source: DatasetSource,
  columns: DatasetColumn[],
  options?: LoadDatasetOptions,
): Promise<DataRow[]> => {
  options?.signal?.throwIfAborted()
  if (source.rows) {
    if (source.type === 'rows') {
      return shapeChunked(assertRowTuples(source.rows), (row) => mapTupleRow(row, columns), options)
    }
    return shapeRows(source.rows as readonly DataRow[], columns, options)
  }
  const text = await source.blob.text()
  options?.signal?.throwIfAborted()
  if (source.type === 'rows') {
    const parsed: unknown = JSON.parse(text.trim() || '[]')
    return shapeChunked(assertRowTuples(parsed), (row) => mapTupleRow(row, columns), options)
  }
  return shapeRows(source.type === 'csv' ? parseCsv(text) : parseJson(text), columns, options)
}
