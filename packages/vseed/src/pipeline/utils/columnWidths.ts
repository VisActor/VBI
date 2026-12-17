import type {
  ListTableConstructorOptions,
  PivotChartConstructorOptions,
  PivotTableConstructorOptions,
} from '@visactor/vtable'
import { FoldXMeasureId, FoldYMeasureId } from 'src/dataReshape/constant'
import type { ColumnWidth, ColumnWidths, Measures } from 'src/types'

export type VTableDimensionPathSegment = { dimensionKey: string; value: string | number }

export type VTableDimensionPathItem = VTableDimensionPathSegment | { indicatorKey: string }

export type VTableColumnWidthConfigItem = {
  dimensions: VTableDimensionPathItem[]
  width: number
}

type PivotSpecLike = PivotTableConstructorOptions | PivotChartConstructorOptions

export type ApplyPivotColumnWidthsOptions = {
  /** Apply field-level widths to `spec.columns` definitions (PivotTable). */
  applyToColumns?: boolean
  /** Apply field-level widths to `spec.indicators` definitions (PivotTable). */
  applyToIndicators?: boolean
  /** Reshaped measure groups for mapping `field` to reshaped `indicatorKey` (PivotChart). */
  reshapeMeasures?: Measures[]
  /** X-axis measure IDs used as values under `FoldXMeasureId` (multi-measure scatter PivotChart). */
  foldXMeasureIds?: string[]
}

type ColumnRule = {
  field?: string
  columns: Record<string, string | number>
  width: number
  index: number
}

type NormalizedColumnWidths = {
  byField: Map<string, number>
  indicatorHeaderWidth?: number
  columnRules: ColumnRule[]
}

const getDimensionKey = (item: string | { dimensionKey: string }) =>
  typeof item === 'string' ? item : item.dimensionKey

const getIndicatorKey = (item: string | { indicatorKey: string }) =>
  typeof item === 'string' ? item : item.indicatorKey

const hasOwn = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key)

function normalizeColumnWidths(rules?: ColumnWidths): NormalizedColumnWidths | undefined {
  if (!rules?.length) {
    return undefined
  }

  const byField = new Map<string, number>()
  let indicatorHeaderWidth: number | undefined
  const columnRules: ColumnRule[] = []

  for (let index = 0; index < rules.length; index++) {
    const rule = rules[index]
    if ('role' in rule) {
      indicatorHeaderWidth = rule.width
    } else if ('field' in rule) {
      if (rule.columns !== undefined) {
        columnRules.push({ field: rule.field, columns: rule.columns, width: rule.width, index })
      } else {
        byField.set(rule.field, rule.width)
      }
    } else {
      columnRules.push({ columns: rule.columns, width: rule.width, index })
    }
  }

  // Specificity ordering: { field, columns } > { columns }; within the same tier,
  // more constrained `columns` conditions win; ties break by later rule declaration.
  columnRules.sort((a, b) => {
    const hasFieldDiff = Number(b.field !== undefined) - Number(a.field !== undefined)
    if (hasFieldDiff !== 0) {
      return hasFieldDiff
    }
    const conditionCountDiff = Object.keys(b.columns).length - Object.keys(a.columns).length
    if (conditionCountDiff !== 0) {
      return conditionCountDiff
    }
    return b.index - a.index
  })

  return {
    byField,
    indicatorHeaderWidth,
    columnRules,
  }
}

function flattenPivotRecords(records: unknown): Record<string, unknown>[] {
  if (Array.isArray(records)) {
    return records.filter((item): item is Record<string, unknown> => item != null && typeof item === 'object')
  }
  if (records && typeof records === 'object') {
    const flat: Record<string, unknown>[] = []
    for (const value of Object.values(records as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item != null && typeof item === 'object') {
            flat.push(item as Record<string, unknown>)
          }
        }
      }
    }
    return flat
  }
  return []
}

/**
 * Extract unique expanded column dimension paths from pivot records in `columnKeys` order.
 * Mirrors VTable's column header tree construction so partial `{ columns }` rules expand
 * to complete leaf paths with the exact segment count VTable requires.
 */
export function extractColumnDimensionTuples(records: unknown, columnKeys: string[]): VTableDimensionPathSegment[][] {
  if (columnKeys.length === 0) {
    return []
  }

  const flatRecords = flattenPivotRecords(records)
  if (flatRecords.length === 0) {
    return []
  }

  const activeKeys = columnKeys.filter((key) => flatRecords.some((record) => hasOwn(record, key)))
  if (activeKeys.length === 0) {
    return []
  }

  const seen = new Set<string>()
  const tuples: VTableDimensionPathSegment[][] = []

  for (const record of flatRecords) {
    const segments: VTableDimensionPathSegment[] = []
    for (const key of activeKeys) {
      if (hasOwn(record, key)) {
        segments.push({ dimensionKey: key, value: record[key] as string | number })
      }
    }
    if (segments.length === activeKeys.length) {
      const dedupeKey = JSON.stringify(segments.map((seg) => [seg.dimensionKey, seg.value]))
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey)
        tuples.push(segments)
      }
    }
  }

  return tuples
}

/**
 * Recursively apply field-level rules to leaf columns of a ListTable spec without mutating input nodes.
 */
export function applyListTableColumnWidths(
  spec: Partial<ListTableConstructorOptions>,
  columnWidths?: ColumnWidths,
): Partial<ListTableConstructorOptions> {
  const normalized = normalizeColumnWidths(columnWidths)
  if (!normalized || normalized.byField.size === 0 || !Array.isArray(spec.columns)) {
    return spec
  }

  const mapColumns = (columns: any[]): any[] =>
    columns.map((col) => {
      if (Array.isArray(col.columns)) {
        return {
          ...col,
          columns: mapColumns(col.columns),
        }
      }
      const fieldWidth = typeof col.field === 'string' ? normalized.byField.get(col.field) : undefined
      return fieldWidth == null ? col : { ...col, width: fieldWidth }
    })

  return {
    ...spec,
    columns: mapColumns(spec.columns) as ListTableConstructorOptions['columns'],
  }
}

export function buildIndicatorHeaderColWidth(
  rowDimensionCount: number,
  indicatorHeaderWidth?: number,
): (number | 'auto')[] | undefined {
  if (indicatorHeaderWidth == null) {
    return undefined
  }
  return [...Array.from({ length: rowDimensionCount }, () => 'auto' as const), indicatorHeaderWidth]
}

const pushUniqueColumnWidth = (
  config: VTableColumnWidthConfigItem[],
  seenPaths: Set<string>,
  dimensions: VTableDimensionPathItem[],
  width: number,
) => {
  const pathKey = JSON.stringify(
    dimensions.map((item) =>
      'indicatorKey' in item ? ['i', item.indicatorKey] : ['d', item.dimensionKey, item.value],
    ),
  )
  if (!seenPaths.has(pathKey)) {
    seenPaths.add(pathKey)
    config.push({ dimensions, width })
  }
}

export function buildPivotColumnWidthConfig(
  rules: ColumnWidth[] | undefined,
  options: {
    indicatorsAsCol: boolean
    indicatorKeys: string[]
    reshapeMeasures?: Measures[]
    hasFoldXMeasureCol?: boolean
    foldXMeasureIds?: string[]
    columnTuples?: VTableDimensionPathSegment[][]
  },
): VTableColumnWidthConfigItem[] | undefined {
  const normalized = normalizeColumnWidths(rules)
  if (!normalized || normalized.columnRules.length === 0) {
    return undefined
  }

  const {
    indicatorsAsCol,
    indicatorKeys,
    reshapeMeasures,
    hasFoldXMeasureCol = false,
    foldXMeasureIds = [],
    columnTuples = [],
  } = options
  const config: VTableColumnWidthConfigItem[] = []
  const seenPaths = new Set<string>()

  for (const rule of normalized.columnRules) {
    const conditions = Object.entries(rule.columns)
    let effectiveConditions: Array<[string, string | number]> = conditions
    let targetIndicatorKeys: string[] | undefined

    if (rule.field !== undefined) {
      if (indicatorsAsCol) {
        const matchedIndex = indicatorKeys.findIndex(
          (indicatorKey, idx) =>
            indicatorKey === rule.field || Boolean(reshapeMeasures?.[idx]?.some((m) => m.id === rule.field)),
        )
        if (matchedIndex < 0) {
          continue
        }
        targetIndicatorKeys = [indicatorKeys[matchedIndex]]
      } else if (hasFoldXMeasureCol && (foldXMeasureIds.length === 0 || foldXMeasureIds.includes(rule.field))) {
        effectiveConditions = [...conditions, [FoldXMeasureId, rule.field]]
      } else {
        continue
      }
    } else if (indicatorsAsCol) {
      targetIndicatorKeys = indicatorKeys
    }

    if (columnTuples.length > 0) {
      const matchedTuples = columnTuples.filter((tuple) =>
        effectiveConditions.every(([dimKey, expectedVal]) =>
          tuple.some((seg) => seg.dimensionKey === dimKey && seg.value === expectedVal),
        ),
      )

      for (const tuple of matchedTuples) {
        if (targetIndicatorKeys) {
          for (const indicatorKey of targetIndicatorKeys) {
            pushUniqueColumnWidth(config, seenPaths, [...tuple, { indicatorKey }], rule.width)
          }
        } else {
          pushUniqueColumnWidth(config, seenPaths, tuple, rule.width)
        }
      }
      continue
    }

    const baseSegments: VTableDimensionPathSegment[] = effectiveConditions.map(([dimensionKey, value]) => ({
      dimensionKey,
      value,
    }))

    if (targetIndicatorKeys) {
      for (const indicatorKey of targetIndicatorKeys) {
        pushUniqueColumnWidth(config, seenPaths, [...baseSegments, { indicatorKey }], rule.width)
      }
    } else if (rule.field === undefined && hasFoldXMeasureCol && foldXMeasureIds.length > 0) {
      for (const measureId of foldXMeasureIds) {
        pushUniqueColumnWidth(
          config,
          seenPaths,
          [...baseSegments, { dimensionKey: FoldXMeasureId, value: measureId }],
          rule.width,
        )
      }
    } else {
      pushUniqueColumnWidth(config, seenPaths, baseSegments, rule.width)
    }
  }

  return config.length > 0 ? config : undefined
}

/**
 * Unified column-width application for both PivotTable and PivotChart specs:
 * - Row headers (`{ field }` + `FoldYMeasureId` -> `{ role: 'indicatorHeader' }`)
 * - Optional column dimensions & indicators (`{ field }`)
 * - Virtual indicator-name row header (`defaultHeaderColWidth` when `hideIndicatorName === false`)
 * - Expanded column rules (`{ field, columns }` / `{ columns }` -> `columnWidthConfig`)
 */
export function applyPivotColumnWidths<T extends Partial<PivotSpecLike>>(
  spec: T,
  columnWidths?: ColumnWidths,
  options: ApplyPivotColumnWidthsOptions = {},
): T {
  const normalized = normalizeColumnWidths(columnWidths)
  if (!normalized) {
    return spec
  }

  const { applyToColumns = false, applyToIndicators = false, reshapeMeasures, foldXMeasureIds } = options
  const { byField, indicatorHeaderWidth } = normalized
  const hasFieldWidths = byField.size > 0
  const result = { ...spec } as Record<string, any>

  const rows = Array.isArray(result.rows) ? result.rows : []
  const columns = Array.isArray(result.columns) ? result.columns : []
  const indicators = Array.isArray(result.indicators) ? result.indicators : []

  if (rows.length > 0 && (hasFieldWidths || indicatorHeaderWidth != null)) {
    result.rows = rows.map((row: any) => {
      const key = getDimensionKey(row)
      const width = key === FoldYMeasureId ? indicatorHeaderWidth : byField.get(key)
      if (width == null) {
        return row
      }
      return typeof row === 'string' ? { dimensionKey: row, title: row, width } : { ...row, width }
    })
  }

  if (applyToColumns && columns.length > 0 && hasFieldWidths) {
    result.columns = columns.map((col: any) => {
      const key = getDimensionKey(col)
      const width = byField.get(key)
      if (width == null) {
        return col
      }
      return typeof col === 'string' ? { dimensionKey: col, title: col, width } : { ...col, width }
    })
  }

  if (applyToIndicators && indicators.length > 0 && hasFieldWidths) {
    result.indicators = indicators.map((indicator: any) => {
      const key = getIndicatorKey(indicator)
      const width = byField.get(key)
      if (width == null) {
        return indicator
      }
      return typeof indicator === 'string'
        ? { indicatorKey: indicator, title: indicator, width }
        : { ...indicator, width }
    })
  }

  const indicatorsAsCol = Boolean(result.indicatorsAsCol)
  const columnKeys = columns.map(getDimensionKey)
  const hasFoldYMeasureRow = rows.some((row: any) => getDimensionKey(row) === FoldYMeasureId)
  const hasFoldXMeasureCol = columnKeys.includes(FoldXMeasureId)

  if (result.hideIndicatorName === false && !indicatorsAsCol && !hasFoldYMeasureRow) {
    const defaultHeaderColWidth = buildIndicatorHeaderColWidth(rows.length, indicatorHeaderWidth)
    if (defaultHeaderColWidth) {
      result.defaultHeaderColWidth = defaultHeaderColWidth
    }
  }

  const columnWidthConfig = buildPivotColumnWidthConfig(columnWidths, {
    indicatorsAsCol,
    indicatorKeys: indicators.map(getIndicatorKey),
    reshapeMeasures,
    hasFoldXMeasureCol,
    foldXMeasureIds,
    columnTuples: extractColumnDimensionTuples(result.records, columnKeys),
  })
  if (columnWidthConfig) {
    result.columnWidthConfig = columnWidthConfig
  }

  return result as T
}
