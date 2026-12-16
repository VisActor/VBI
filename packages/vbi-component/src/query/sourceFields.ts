import type { DatasetColumn } from '@visactor/vquery'

export interface SourceField {
  id: string
  name: string
  type: 'string' | 'number' | 'date' | 'datetime'
  numericKind?: 'integer' | 'decimal'
}

export function sourceFieldRole(field: SourceField) {
  return field.type === 'number' ? 'measures' : 'dimensions'
}

type FieldKind = Exclude<SourceField['type'], 'number'> | NonNullable<SourceField['numericKind']>

function isNumeric(kind?: FieldKind): kind is 'integer' | 'decimal' {
  return kind === 'integer' || kind === 'decimal'
}

export type SourceRows = readonly (readonly (string | number | null | undefined)[])[]

function declaredType(dataType?: string): FieldKind | undefined {
  let type = dataType?.trim().toLowerCase() ?? ''
  let wrapper = /^(?:nullable|lowcardinality)\((.+)\)$/.exec(type)
  while (wrapper) {
    type = wrapper[1].trim()
    wrapper = /^(?:nullable|lowcardinality)\((.+)\)$/.exec(type)
  }
  const base = type.split(/[\s(<]/)[0]
  if (!base || base === 'unknown' || base === 'null' || base === 'void') {
    return undefined
  }
  if (/^(tinyint|smallint|mediumint|integer|bigint|largeint|long|u?int(8|16|32|64|128|256)?)$/.test(base)) {
    return 'integer'
  }
  if (/^(float(32|64)?|double|real)$/.test(base)) {
    return 'decimal'
  }
  if (/^(decimal(v[23]|32|64|128|256)?|numeric|number)$/.test(base)) {
    const zeroScale = /^decimal(32|64|128|256)$/.test(base) ? /\(\s*0+\s*\)/ : /\(\s*\d+\s*(?:,\s*0+\s*)?\)/
    return zeroScale.test(type) ? 'integer' : 'decimal'
  }
  if (base.startsWith('date') && !base.startsWith('datetime')) {
    return 'date'
  }
  if (base.startsWith('timestamp') || base.startsWith('datetime')) {
    return 'datetime'
  }
  return 'string'
}

function decimalIdentity(text: string) {
  const [mantissa, exponent = '0'] = text.toLowerCase().split('e')
  const [integer, fraction = ''] = mantissa.replace(/^[+-]/, '').split('.')
  const digits = (integer + fraction).replace(/^0+/, '')
  if (!digits) {
    return '0'
  }
  const coefficient = digits.replace(/0+$/, '')
  const scale = Number(exponent) - fraction.length + digits.length - coefficient.length
  return (mantissa.startsWith('-') ? '-' : '') + coefficient + 'e' + scale
}

function valueType(value: string | number, declared?: FieldKind): FieldKind {
  const text = String(value)
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) {
    const number = Number(text)
    if (
      !Number.isFinite(number) ||
      (Number.isInteger(number) && !Number.isSafeInteger(number)) ||
      (String(number) !== text && decimalIdentity(String(number)) !== decimalIdentity(text))
    ) {
      return 'string'
    }
    if (isNumeric(declared)) {
      return declared
    }
    if (/^[+-]?0\d/.test(text)) {
      return 'string'
    }
    return Number.isInteger(number) && !text.includes('.') ? 'integer' : 'decimal'
  }
  if (
    /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(text) &&
    Number.isFinite(Date.parse(text))
  ) {
    return text.length === 10 ? 'date' : 'datetime'
  }
  return 'string'
}

const missingTypedValues = new Set(['', 'NULL', '(null)', 'NaN', 'nan'])

export function sourceValue(type: SourceField['type'], value: SourceRows[number][number]) {
  if (value == null || (type !== 'string' && typeof value === 'string' && missingTypedValues.has(value))) {
    return null
  }
  return value
}

export function inferFields(
  columns: readonly string[],
  rows: SourceRows,
  schema?: readonly string[],
  useColumnNamesAsIds = true,
): SourceField[] {
  const declared = columns.map((_, i) => declaredType(schema?.[i]))
  const types = declared.slice()
  const sampleEnd = Math.min(rows.length, 512)
  for (let i = 0; i < columns.length; i++) {
    if ((declared[i] && !isNumeric(declared[i])) || types[i] === 'string') {
      continue
    }
    for (let j = 0; j < sampleEnd; j++) {
      const value = rows[j]?.[i]
      if (value == null || (typeof value === 'string' && missingTypedValues.has(value))) {
        continue
      }
      const type = valueType(value, declared[i])
      const current = types[i]
      if (current === type) {
        continue
      }
      if (type === 'string' || (current && isNumeric(current) !== isNumeric(type))) {
        types[i] = 'string'
        break
      }
      if (current !== 'datetime' && current !== 'decimal') {
        types[i] = type
      }
    }
  }
  return columns.map((name, i) => {
    const kind = types[i] ?? 'string'
    const id = useColumnNamesAsIds ? name : 'c' + i
    return isNumeric(kind) ? { id, name, type: 'number', numericKind: kind } : { id, name, type: kind }
  })
}

export function schemaToSourceFields(columns: readonly DatasetColumn[]): SourceField[] {
  return columns.map((col) => {
    if (col.type === 'number') {
      return { id: col.name, name: col.name, type: 'number', numericKind: 'decimal' }
    }
    if (col.type === 'date') {
      return { id: col.name, name: col.name, type: 'date' }
    }
    if (col.type === 'datetime' || col.type === 'timestamp') {
      return { id: col.name, name: col.name, type: 'datetime' }
    }
    return { id: col.name, name: col.name, type: 'string' }
  })
}
