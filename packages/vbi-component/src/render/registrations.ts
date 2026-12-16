import {
  Builder,
  registerArea,
  registerAreaPercent,
  registerBar,
  registerBarParallel,
  registerBarPercent,
  registerBoxPlot,
  registerCirclePacking,
  registerColumn,
  registerColumnParallel,
  registerColumnPercent,
  registerDarkTheme,
  registerDonut,
  registerDualAxis,
  registerFunnel,
  registerGauge,
  registerGaugeSegment,
  registerHeatmap,
  registerHierarchySankey,
  registerHistogram,
  registerLightTheme,
  registerLine,
  registerPie,
  registerPivotTable,
  registerRaceBar,
  registerRaceColumn,
  registerRaceDonut,
  registerRaceLine,
  registerRacePie,
  registerRaceScatter,
  registerRadar,
  registerRose,
  registerRoseParallel,
  registerSankey,
  registerScatter,
  registerSunburst,
  registerTable,
  registerTreeMap,
  registerWaterfall,
  type VSeed,
} from '@visactor/vseed'
import type { ChartType } from './catalog'

const registrations: Record<ChartType, () => void> = {
  table: registerTable,
  pivotTable: registerPivotTable,
  column: registerColumn,
  columnParallel: registerColumnParallel,
  columnPercent: registerColumnPercent,
  bar: registerBar,
  barParallel: registerBarParallel,
  barPercent: registerBarPercent,
  dualAxis: registerDualAxis,
  waterfall: registerWaterfall,
  line: registerLine,
  area: registerArea,
  areaPercent: registerAreaPercent,
  pie: registerPie,
  donut: registerDonut,
  rose: registerRose,
  roseParallel: registerRoseParallel,
  funnel: registerFunnel,
  gauge: registerGauge,
  gaugeSegment: registerGaugeSegment,
  scatter: registerScatter,
  radar: registerRadar,
  heatmap: registerHeatmap,
  boxPlot: registerBoxPlot,
  histogram: registerHistogram,
  treeMap: registerTreeMap,
  sunburst: registerSunburst,
  circlePacking: registerCirclePacking,
  sankey: registerSankey,
  hierarchySankey: registerHierarchySankey,
  raceBar: registerRaceBar,
  raceColumn: registerRaceColumn,
  raceLine: registerRaceLine,
  raceScatter: registerRaceScatter,
  racePie: registerRacePie,
  raceDonut: registerRaceDonut,
}

type Chart = NonNullable<VSeed['chartType']>

function hasPipelines(type: Chart) {
  return Boolean(Builder.getAdvancedPipeline(type) && Builder.getSpecPipeline(type))
}

export function prepareChart(type: VSeed['chartType'], theme: string, baseMode: 'light' | 'dark' = 'light') {
  if (!Builder.getTheme('light')) {
    registerLightTheme()
  }
  if (!Builder.getTheme('dark')) {
    registerDarkTheme()
  }
  if (theme !== 'light' && theme !== 'dark' && !Builder.getTheme(theme)) {
    if (baseMode === 'dark') {
      registerDarkTheme()
    } else {
      registerLightTheme()
    }
  }
  if (!type || hasPipelines(type)) {
    return
  }
  const register = registrations[type as ChartType]
  if (!register) {
    throw new Error(`Unsupported chart type: ${type}`)
  }
  register()
}
