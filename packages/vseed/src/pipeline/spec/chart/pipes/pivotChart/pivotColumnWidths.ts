import type { PivotChartConstructorOptions } from '@visactor/vtable'
import { FoldYMeasureId } from 'src/dataReshape/constant'
import { buildIndicatorHeaderColWidth, buildPivotChartColumnWidthConfig } from 'src/pipeline/utils'
import type { Measures, PivotChartSpecPipe } from 'src/types'

export const pivotColumnWidths: PivotChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const columnWidths = advancedVSeed.columnWidths
  if (!columnWidths) {
    return spec
  }

  const result = { ...spec } as PivotChartConstructorOptions
  const rows = Array.isArray(result.rows) ? result.rows : []
  const indicatorsAsCol = Boolean(result.indicatorsAsCol)
  const hasFoldYMeasureRow = rows.some((row) => (typeof row === 'string' ? row : row.dimensionKey) === FoldYMeasureId)

  if (result.hideIndicatorName === false && !indicatorsAsCol && !hasFoldYMeasureRow) {
    const defaultHeaderColWidth = buildIndicatorHeaderColWidth(rows.length, columnWidths.indicatorHeaderWidth)
    if (defaultHeaderColWidth) {
      result.defaultHeaderColWidth = defaultHeaderColWidth
    }
  }

  const indicators = (Array.isArray(result.indicators) ? result.indicators : []).map((indicator) => ({
    indicatorKey: typeof indicator === 'string' ? indicator : indicator.indicatorKey,
  }))
  const columnWidthConfig = buildPivotChartColumnWidthConfig(columnWidths.byPath, {
    indicatorsAsCol,
    indicators,
    reshapeMeasures: advancedVSeed.reshapeMeasures as Measures[] | undefined,
  })
  if (columnWidthConfig) {
    result.columnWidthConfig = columnWidthConfig as PivotChartConstructorOptions['columnWidthConfig']
  }

  return result
}
