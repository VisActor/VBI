import type { ListTableConstructorOptions } from '@visactor/vtable'
import { applyListTableColumnWidths } from 'src/pipeline/utils'
import type { ListTableSpecPipe } from 'src/types'

export const tableColumnWidths: ListTableSpecPipe = (spec, context) => {
  return applyListTableColumnWidths(spec as Partial<ListTableConstructorOptions>, context.advancedVSeed.columnWidths)
}
