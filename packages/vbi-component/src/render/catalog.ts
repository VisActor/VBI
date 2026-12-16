export const chartFamilies = {
  tables: ['table', 'pivotTable'],
  comparison: [
    'column',
    'columnParallel',
    'columnPercent',
    'bar',
    'barParallel',
    'barPercent',
    'dualAxis',
    'waterfall',
  ],
  trends: ['line', 'area', 'areaPercent'],
  proportion: ['pie', 'donut', 'rose', 'roseParallel', 'funnel', 'gauge', 'gaugeSegment'],
  distribution: ['scatter', 'heatmap', 'radar', 'boxPlot', 'histogram'],
  hierarchy: ['treeMap', 'sunburst', 'circlePacking', 'sankey', 'hierarchySankey'],
  dynamic: ['raceBar', 'raceColumn', 'raceLine', 'raceScatter', 'racePie', 'raceDonut'],
} as const

export type ChartFamily = keyof typeof chartFamilies
export type ChartType = (typeof chartFamilies)[ChartFamily][number]

export const chartFamilyNames = Object.keys(chartFamilies) as ChartFamily[]

export function getChartFamily(chartType: string): ChartFamily | undefined {
  return chartFamilyNames.find((family) => chartFamilies[family].some((type) => type === chartType))
}
