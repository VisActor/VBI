import type {
  ListTableConstructorOptions,
  PivotChartConstructorOptions,
  PivotTableConstructorOptions,
} from '@visactor/vtable'
import { FoldXMeasureId, FoldYMeasureId } from 'src/dataReshape/constant'
import type { ColumnWidthByPath, ColumnWidths, Measures } from 'src/types'

export type VTableDimensionPathItem = { dimensionKey: string; value: string | number } | { indicatorKey: string }

export type VTableColumnWidthConfigItem = {
  dimensions: VTableDimensionPathItem[]
  width: number
}

type PivotSpecLike = PivotTableConstructorOptions | PivotChartConstructorOptions

export type ApplyPivotColumnWidthsOptions = {
  /** Apply `byField` to `spec.columns` definitions (PivotTable). */
  applyToColumns?: boolean
  /** Apply `byField` to `spec.indicators` definitions (PivotTable). */
  applyToIndicators?: boolean
  /** Reshaped measure groups for mapping `measureId` to reshaped `indicatorKey` (PivotChart). */
  reshapeMeasures?: Measures[]
  /** X-axis measure IDs used as values under `FoldXMeasureId` (multi-measure scatter PivotChart). */
  foldXMeasureIds?: string[]
}

const getDimensionKey = (item: string | { dimensionKey: string }) =>
  typeof item === 'string' ? item : item.dimensionKey

const getIndicatorKey = (item: string | { indicatorKey: string }) =>
  typeof item === 'string' ? item : item.indicatorKey

/**
 * Recursively apply `byField` widths to leaf columns of a ListTable spec without mutating input nodes.
 */
export function applyListTableColumnWidths(
  spec: Partial<ListTableConstructorOptions>,
  columnWidths?: ColumnWidths,
): Partial<ListTableConstructorOptions> {
  const byField = columnWidths?.byField
  if (!byField || !Array.isArray(spec.columns)) {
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
      const fieldWidth = typeof col.field === 'string' ? byField[col.field] : undefined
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
  byPath: ColumnWidthByPath[] | undefined,
  options: {
    indicatorsAsCol: boolean
    indicatorKeys: string[]
    reshapeMeasures?: Measures[]
    hasFoldXMeasureCol?: boolean
    foldXMeasureIds?: string[]
  },
): VTableColumnWidthConfigItem[] | undefined {
  if (!byPath?.length) {
    return undefined
  }

  const { indicatorsAsCol, indicatorKeys, reshapeMeasures, hasFoldXMeasureCol = false, foldXMeasureIds = [] } = options
  const config: VTableColumnWidthConfigItem[] = []

  for (const item of byPath) {
    const dimensionItems: VTableDimensionPathItem[] = []
    const measureIds: string[] = []

    for (const segment of item.path) {
      if ('dimensionId' in segment) {
        dimensionItems.push({ dimensionKey: segment.dimensionId, value: segment.value })
      } else {
        measureIds.push(segment.measureId)
      }
    }

    if (measureIds.length > 1) {
      continue
    }

    if (indicatorsAsCol) {
      if (measureIds.length === 1) {
        const targetMeasureId = measureIds[0]
        const matchedIndex = indicatorKeys.findIndex(
          (indicatorKey, idx) =>
            indicatorKey === targetMeasureId || Boolean(reshapeMeasures?.[idx]?.some((m) => m.id === targetMeasureId)),
        )
        if (matchedIndex < 0) {
          continue
        }
        config.push({
          dimensions: [...dimensionItems, { indicatorKey: indicatorKeys[matchedIndex] }],
          width: item.width,
        })
        continue
      }

      for (const indicatorKey of indicatorKeys) {
        config.push({
          dimensions: [...dimensionItems, { indicatorKey }],
          width: item.width,
        })
      }
      continue
    }

    if (hasFoldXMeasureCol) {
      if (measureIds.length === 1) {
        const targetMeasureId = measureIds[0]
        if (foldXMeasureIds.length > 0 && !foldXMeasureIds.includes(targetMeasureId)) {
          continue
        }
        config.push({
          dimensions: [...dimensionItems, { dimensionKey: FoldXMeasureId, value: targetMeasureId }],
          width: item.width,
        })
        continue
      }

      if (foldXMeasureIds.length > 0) {
        for (const measureId of foldXMeasureIds) {
          config.push({
            dimensions: [...dimensionItems, { dimensionKey: FoldXMeasureId, value: measureId }],
            width: item.width,
          })
        }
        continue
      }
    }

    if (measureIds.length > 0) {
      continue
    }

    config.push({ dimensions: dimensionItems, width: item.width })
  }

  return config.length > 0 ? config : undefined
}

/**
 * Unified column-width application for both PivotTable and PivotChart specs:
 * - Row headers (`byField` + `FoldYMeasureId` -> `indicatorHeaderWidth`)
 * - Optional column dimensions & indicators (`byField`)
 * - Virtual indicator-name row header (`defaultHeaderColWidth` when `hideIndicatorName === false`)
 * - Expanded column path overrides (`byPath` -> `columnWidthConfig`)
 */
export function applyPivotColumnWidths<T extends Partial<PivotSpecLike>>(
  spec: T,
  columnWidths?: ColumnWidths,
  options: ApplyPivotColumnWidthsOptions = {},
): T {
  if (!columnWidths) {
    return spec
  }

  const { applyToColumns = false, applyToIndicators = false, reshapeMeasures, foldXMeasureIds } = options
  const byField = columnWidths.byField
  const indicatorHeaderWidth = columnWidths.indicatorHeaderWidth
  const result = { ...spec } as Record<string, any>

  const rows = Array.isArray(result.rows) ? result.rows : []
  const columns = Array.isArray(result.columns) ? result.columns : []
  const indicators = Array.isArray(result.indicators) ? result.indicators : []

  if (rows.length > 0 && (byField || indicatorHeaderWidth != null)) {
    result.rows = rows.map((row: any) => {
      const key = getDimensionKey(row)
      const width = key === FoldYMeasureId ? indicatorHeaderWidth : byField?.[key]
      if (width == null) {
        return row
      }
      return typeof row === 'string' ? { dimensionKey: row, title: row, width } : { ...row, width }
    })
  }

  if (applyToColumns && columns.length > 0 && byField) {
    result.columns = columns.map((col: any) => {
      const key = getDimensionKey(col)
      const width = byField[key]
      if (width == null) {
        return col
      }
      return typeof col === 'string' ? { dimensionKey: col, title: col, width } : { ...col, width }
    })
  }

  if (applyToIndicators && indicators.length > 0 && byField) {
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

  const columnWidthConfig = buildPivotColumnWidthConfig(columnWidths.byPath, {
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
