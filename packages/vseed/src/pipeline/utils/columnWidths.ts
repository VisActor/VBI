import type {
  ListTableConstructorOptions,
  PivotChartConstructorOptions,
  PivotTableConstructorOptions,
} from '@visactor/vtable'
import { FoldXMeasureId, FoldYMeasureId } from 'src/dataReshape/constant'
import type { ColumnWidth, ColumnWidths, Measures } from 'src/types'

export type VTableDimensionPathItem = { dimensionKey: string; value: string | number } | { indicatorKey: string }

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

type NormalizedColumnWidths = {
  byField: Record<string, number>
  hasFieldWidths: boolean
  indicatorHeaderWidth?: number
  specificColumnRules: Array<{ field: string; columns: Record<string, string | number>; width: number }>
  groupColumnRules: Array<{ columns: Record<string, string | number>; width: number }>
}

const getDimensionKey = (item: string | { dimensionKey: string }) =>
  typeof item === 'string' ? item : item.dimensionKey

const getIndicatorKey = (item: string | { indicatorKey: string }) =>
  typeof item === 'string' ? item : item.indicatorKey

function normalizeColumnWidths(rules?: ColumnWidths): NormalizedColumnWidths | undefined {
  if (!rules?.length) {
    return undefined
  }

  const byField: Record<string, number> = {}
  let hasFieldWidths = false
  let indicatorHeaderWidth: number | undefined
  const specificColumnRules: NormalizedColumnWidths['specificColumnRules'] = []
  const groupColumnRules: NormalizedColumnWidths['groupColumnRules'] = []

  for (const rule of rules) {
    if ('role' in rule) {
      indicatorHeaderWidth = rule.width
    } else if ('field' in rule) {
      if (rule.columns !== undefined) {
        specificColumnRules.push({ field: rule.field, columns: rule.columns, width: rule.width })
      } else {
        byField[rule.field] = rule.width
        hasFieldWidths = true
      }
    } else {
      groupColumnRules.push({ columns: rule.columns, width: rule.width })
    }
  }

  return {
    byField,
    hasFieldWidths,
    indicatorHeaderWidth,
    specificColumnRules,
    groupColumnRules,
  }
}

const toDimensionItems = (columns: Record<string, string | number>): VTableDimensionPathItem[] =>
  Object.entries(columns).map(([dimensionKey, value]) => ({ dimensionKey, value }))

/**
 * Recursively apply field-level rules to leaf columns of a ListTable spec without mutating input nodes.
 */
export function applyListTableColumnWidths(
  spec: Partial<ListTableConstructorOptions>,
  columnWidths?: ColumnWidths,
): Partial<ListTableConstructorOptions> {
  const normalized = normalizeColumnWidths(columnWidths)
  if (!normalized?.hasFieldWidths || !Array.isArray(spec.columns)) {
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
      const fieldWidth = typeof col.field === 'string' ? normalized.byField[col.field] : undefined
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

export function buildPivotColumnWidthConfig(
  rules: ColumnWidth[] | undefined,
  options: {
    indicatorsAsCol: boolean
    indicatorKeys: string[]
    reshapeMeasures?: Measures[]
    hasFoldXMeasureCol?: boolean
    foldXMeasureIds?: string[]
  },
): VTableColumnWidthConfigItem[] | undefined {
  const normalized = normalizeColumnWidths(rules)
  if (!normalized || (!normalized.specificColumnRules.length && !normalized.groupColumnRules.length)) {
    return undefined
  }

  const { indicatorsAsCol, indicatorKeys, reshapeMeasures, hasFoldXMeasureCol = false, foldXMeasureIds = [] } = options
  const config: VTableColumnWidthConfigItem[] = []

  // VTable applies the first matching entry per column (_widthResizedColMap).
  // Emit higher-specificity rules ({ field, columns }) before group rules ({ columns }),
  // and traverse each bucket in reverse so later user rules override earlier ones.
  for (let i = normalized.specificColumnRules.length - 1; i >= 0; i--) {
    const rule = normalized.specificColumnRules[i]
    const dimensionItems = toDimensionItems(rule.columns)

    if (indicatorsAsCol) {
      const matchedIndex = indicatorKeys.findIndex(
        (indicatorKey, idx) =>
          indicatorKey === rule.field || Boolean(reshapeMeasures?.[idx]?.some((m) => m.id === rule.field)),
      )
      if (matchedIndex >= 0) {
        config.push({
          dimensions: [...dimensionItems, { indicatorKey: indicatorKeys[matchedIndex] }],
          width: rule.width,
        })
      }
      continue
    }

    if (hasFoldXMeasureCol && (foldXMeasureIds.length === 0 || foldXMeasureIds.includes(rule.field))) {
      config.push({
        dimensions: [...dimensionItems, { dimensionKey: FoldXMeasureId, value: rule.field }],
        width: rule.width,
      })
    }
  }

  for (let i = normalized.groupColumnRules.length - 1; i >= 0; i--) {
    const rule = normalized.groupColumnRules[i]
    const dimensionItems = toDimensionItems(rule.columns)

    if (indicatorsAsCol) {
      for (const indicatorKey of indicatorKeys) {
        config.push({
          dimensions: [...dimensionItems, { indicatorKey }],
          width: rule.width,
        })
      }
      continue
    }

    if (hasFoldXMeasureCol && foldXMeasureIds.length > 0) {
      for (const measureId of foldXMeasureIds) {
        config.push({
          dimensions: [...dimensionItems, { dimensionKey: FoldXMeasureId, value: measureId }],
          width: rule.width,
        })
      }
      continue
    }

    config.push({ dimensions: dimensionItems, width: rule.width })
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
  const { byField, hasFieldWidths, indicatorHeaderWidth } = normalized
  const result = { ...spec } as Record<string, any>

  const rows = Array.isArray(result.rows) ? result.rows : []
  const columns = Array.isArray(result.columns) ? result.columns : []
  const indicators = Array.isArray(result.indicators) ? result.indicators : []

  if (rows.length > 0 && (hasFieldWidths || indicatorHeaderWidth != null)) {
    result.rows = rows.map((row: any) => {
      const key = getDimensionKey(row)
      const width = key === FoldYMeasureId ? indicatorHeaderWidth : byField[key]
      if (width == null) {
        return row
      }
      return typeof row === 'string' ? { dimensionKey: row, title: row, width } : { ...row, width }
    })
  }

  if (applyToColumns && columns.length > 0 && hasFieldWidths) {
    result.columns = columns.map((col: any) => {
      const key = getDimensionKey(col)
      const width = byField[key]
      if (width == null) {
        return col
      }
      return typeof col === 'string' ? { dimensionKey: col, title: col, width } : { ...col, width }
    })
  }

  if (applyToIndicators && indicators.length > 0 && hasFieldWidths) {
    result.indicators = indicators.map((indicator: any) => {
      const key = getIndicatorKey(indicator)
      const width = byField[key]
      if (width == null) {
        return indicator
      }
      return typeof indicator === 'string'
        ? { indicatorKey: indicator, title: indicator, width }
        : { ...indicator, width }
    })
  }

  const indicatorsAsCol = Boolean(result.indicatorsAsCol)
  const hasFoldYMeasureRow = rows.some((row: any) => getDimensionKey(row) === FoldYMeasureId)
  const hasFoldXMeasureCol = columns.some((col: any) => getDimensionKey(col) === FoldXMeasureId)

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
  })
  if (columnWidthConfig) {
    result.columnWidthConfig = columnWidthConfig
  }

  return result as T
}
