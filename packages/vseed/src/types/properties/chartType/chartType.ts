import { z } from 'zod'

export type ChartType =
  | 'table'
  | 'pivotTable'
  // cartesian
  | 'line'
  | 'column'
  | 'columnPercent'
  | 'columnParallel'
  | 'bar'
  | 'barPercent'
  | 'barParallel'
  | 'area'
  | 'areaPercent'
  | 'scatter'
  | 'dualAxis'
  | 'waterfall'
  // polar
  | 'rose'
  | 'roseParallel'
  | 'pie'
  | 'donut'
  | 'radar'
  | 'gauge'
  | 'gaugeSegment'
  // race
  | 'raceBar'
  | 'raceColumn'
  | 'raceScatter'
  | 'raceLine'
  | 'racePie'
  | 'raceDonut'
  // hierarchy
  | 'treeMap'
  | 'sunburst'
  | 'circlePacking'
  | 'hierarchySankey'
  | 'sankey'
  // other
  | 'heatmap'
  | 'funnel'
  | 'boxPlot'
  | 'histogram'

export const zChartType = z.enum([
  'table',
  'pivotTable',
  // cartesian
  'line',
  'column',
  'columnPercent',
  'columnParallel',
  'bar',
  'barPercent',
  'barParallel',
  'raceBar',
  'area',
  'areaPercent',
  'scatter',
  'dualAxis',
  'waterfall',
  // polar
  'rose',
  'roseParallel',
  'pie',
  'donut',
  'radar',
  'gauge',
  'gaugeSegment',
  // race
  'raceBar',
  'raceColumn',
  'raceScatter',
  'raceLine',
  'racePie',
  'raceDonut',
  // hierarchy
  'treeMap',
  'sunburst',
  'circlePacking',
  'hierarchySankey',
  'sankey',
  // other
  'funnel',
  'heatmap',
  'boxPlot',
  'histogram',
])
