import { isPivotChart, isPivotTable, isTable, type VSeed } from '@visactor/vseed'

export function rendererKind(seed: VSeed) {
  if (isTable(seed)) {
    return 'list'
  }
  if (isPivotTable(seed)) {
    return 'pivotTable'
  }
  return isPivotChart(seed) ? 'pivotChart' : 'chart'
}
