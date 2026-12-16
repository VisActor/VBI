import type { QueryConfig } from '../query/model'

export type EditChart = (current: QueryConfig) => QueryConfig

export interface ChartEditing {
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void
  config: QueryConfig
  changeChartType: (type: QueryConfig['chartType']) => void
  onChange: (edit: EditChart) => void
}
