import type { PivotTableConstructorOptions } from '@visactor/vtable'
import { applyPivotColumnWidths } from 'src/pipeline/utils'
import type { PivotTableSpecPipe } from 'src/types'

export const pivotTableColumnWidths: PivotTableSpecPipe = (spec, context) => {
  return applyPivotColumnWidths(spec as Partial<PivotTableConstructorOptions>, context.advancedVSeed.columnWidths, {
    applyToColumns: true,
    applyToIndicators: true,
  })
}
