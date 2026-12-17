import type { PivotChartConstructorOptions } from '@visactor/vtable'
import type { PivotChartSpecPipe } from 'src/types'

export const initPivot: PivotChartSpecPipe = (spec) => {
  const result = { ...spec } as PivotChartConstructorOptions

  return {
    ...result,
    animation: true,
    rows: [],
    columns: [],
    indicators: [],
    records: [],
    widthMode: 'standard',
    autoFillWidth: true,
    defaultHeaderColWidth: 'auto',
    defaultColWidth: 240,

    heightMode: 'standard',
    autoFillHeight: true,
    defaultRowHeight: 180,
    defaultHeaderRowHeight: 'auto',
    autoWrapText: true,

    indicatorsAsCol: false,
    select: {
      highlightMode: 'cell',
      headerSelectMode: 'inline',
    },
    hover: {
      highlightMode: 'cross',
    },
    tooltip: {
      isShowOverflowTextTooltip: true,
    },
    corner: {
      titleOnDimension: 'row',
    },
    animationAppear: {
      duration: 600,
      type: 'all',
      direction: 'row',
    },
  }
}
