import type { CustomThemeConfig } from 'src/types'
import { getDarkTableConfig } from '../common'

import { getLineTheme } from './line'
import { getColumnTheme, getColumnParallelTheme, getColumnPercentTheme } from './column'
import { getBarTheme, getBarParallelTheme, getBarPercentTheme } from './bar'
import { getAreaTheme, getAreaPercentTheme } from './area'
import { getScatterTheme } from './scatter'
import { getDualAxisTheme } from './dualAxis'
import { getWaterfallTheme } from './waterfall'
import { getPieTheme, getDonutTheme } from './pie'
import { getRadarTheme } from './radar'
import { getGaugeSegmentTheme, getGaugeTheme } from './gauge'
import { getRoseTheme, getRoseParallelTheme } from './rose'
import { getFunnelTheme } from './funnel'
import { getHeatmapTheme } from './heatmap'
import { getHistogramTheme } from './histogram'
import { getBoxPlotTheme } from './boxPlot'
import {
  getTreeMapTheme,
  getSunburstTheme,
  getCirclePackingTheme,
  getHierarchySankeyTheme,
  getSankeyTheme,
} from './hierarchy'
import { getRaceBarTheme, getRaceColumnTheme, getRaceScatterTheme } from './race'
import { getRaceLineTheme } from './raceLine'
import { getRacePieTheme, getRaceDonutTheme } from './racePie'

export const darkTheme = (): CustomThemeConfig => {
  const tableConfig = getDarkTableConfig()

  return {
    config: {
      table: tableConfig,
      pivotTable: tableConfig,

      // cartesian
      line: getLineTheme(),
      column: getColumnTheme(),
      columnParallel: getColumnParallelTheme(),
      columnPercent: getColumnPercentTheme(),
      bar: getBarTheme(),
      barParallel: getBarParallelTheme(),
      barPercent: getBarPercentTheme(),
      area: getAreaTheme(),
      areaPercent: getAreaPercentTheme(),
      scatter: getScatterTheme(),
      dualAxis: getDualAxisTheme(),
      waterfall: getWaterfallTheme(),

      // polar
      pie: getPieTheme(),
      donut: getDonutTheme(),
      radar: getRadarTheme(),
      rose: getRoseTheme(),
      roseParallel: getRoseParallelTheme(),
      gauge: getGaugeTheme(),
      gaugeSegment: getGaugeSegmentTheme(),

      // hierarchy
      treeMap: getTreeMapTheme(),
      sunburst: getSunburstTheme(),
      circlePacking: getCirclePackingTheme(),
      hierarchySankey: getHierarchySankeyTheme(),
      sankey: getSankeyTheme(),

      // race
      raceBar: getRaceBarTheme(),
      raceColumn: getRaceColumnTheme(),
      raceScatter: getRaceScatterTheme(),
      raceLine: getRaceLineTheme(),
      racePie: getRacePieTheme(),
      raceDonut: getRaceDonutTheme(),

      // other
      funnel: getFunnelTheme(),
      heatmap: getHeatmapTheme(),
      histogram: getHistogramTheme(),
      boxPlot: getBoxPlotTheme(),
    },
  }
}
