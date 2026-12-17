import type { PivotChartConstructorOptions } from '@visactor/vtable'
import { applyPivotColumnWidths } from 'src/pipeline/utils'
import type { Measure, Measures, PivotChartSpecPipe } from 'src/types'

export const pivotColumnWidths: PivotChartSpecPipe = (spec, context) => {
  const { advancedVSeed } = context
  const foldXMeasureIds = (advancedVSeed.measures ?? [])
    .filter((measure: Measure) => measure.encoding === 'xAxis')
    .map((measure: Measure) => measure.id)

  return applyPivotColumnWidths(spec as Partial<PivotChartConstructorOptions>, advancedVSeed.columnWidths, {
    reshapeMeasures: advancedVSeed.reshapeMeasures as Measures[] | undefined,
    foldXMeasureIds,
  })
}
