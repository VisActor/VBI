import type { PivotTableConstructorOptions } from '@visactor/vtable'
import { buildIndicatorHeaderColWidth, buildPivotTableColumnWidthConfig } from 'src/pipeline/utils'
import type { PivotTableSpecPipe } from 'src/types'

export const pivotTableColumnWidths: PivotTableSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const columnWidths = advancedVSeed.columnWidths
  if (!columnWidths) {
    return spec
  }

  const result = { ...spec } as PivotTableConstructorOptions
  const rows = Array.isArray(result.rows) ? result.rows : []
  const indicatorsAsCol = Boolean(result.indicatorsAsCol)

  if (!indicatorsAsCol && !result.hideIndicatorName) {
    const defaultHeaderColWidth = buildIndicatorHeaderColWidth(rows.length, columnWidths.indicatorHeaderWidth)
    if (defaultHeaderColWidth) {
      result.defaultHeaderColWidth = defaultHeaderColWidth
    }
  }

  const columnWidthConfig = buildPivotTableColumnWidthConfig(columnWidths.byPath, indicatorsAsCol)
  if (columnWidthConfig) {
    result.columnWidthConfig = columnWidthConfig as PivotTableConstructorOptions['columnWidthConfig']
  }

  return result
}
