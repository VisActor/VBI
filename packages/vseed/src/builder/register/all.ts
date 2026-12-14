import {
  registerArea,
  registerAreaPercent,
  registerBar,
  registerRaceBar,
  registerRaceColumn,
  registerRaceScatter,
  registerRaceLine,
  registerRacePie,
  registerRaceDonut,
  registerBarParallel,
  registerBarPercent,
  registerColumn,
  registerColumnParallel,
  registerColumnPercent,
  registerLine,
  registerPie,
  registerDonut,
  registerRose,
  registerRoseParallel,
  registerFunnel,
  registerScatter,
  registerTable,
  registerPivotTable,
  registerHeatmap,
  registerRadar,
  registerDualAxis,
  registerWaterfall,
  registerBoxPlot,
  registerHistogram,
  registerTreeMap,
  registerSunburst,
  registerCirclePacking,
  registerHierarchySankey,
  registerSankey,
  registerGauge,
  registerGaugeSegment,
} from './chartType'
import { registerDarkTheme } from './theme/dark'
import { registerLightTheme } from './theme/light'
/**
 * @description 注册所有内置的图表类型和主题。
 * 包括：表格、透视表、折线图、柱状图、饼图、散点图等所有支持的图表，以及浅色/深色主题。
 * 在初始化应用时调用此函数，以确保所有功能可用。
 */
export const registerAll = () => {
  // table
  registerTable()
  registerPivotTable()
  // cartesian
  registerLine()
  registerColumn()
  registerColumnParallel()
  registerColumnPercent()
  registerBar()
  registerRaceBar()
  registerRaceColumn()
  registerRaceScatter()
  registerRaceLine()
  registerRacePie()
  registerRaceDonut()
  registerBarParallel()
  registerBarPercent()
  registerArea()
  registerAreaPercent()
  registerScatter()
  registerDualAxis()
  registerWaterfall()
  // polar
  registerPie()
  registerDonut()
  registerRose()
  registerRoseParallel()
  registerRadar()
  registerGauge()
  registerGaugeSegment()
  // other
  registerFunnel()
  registerHeatmap()
  registerBoxPlot()
  registerHistogram()
  // hierarchy
  registerTreeMap()
  registerSunburst()
  registerCirclePacking()
  registerHierarchySankey()
  registerSankey()
  // theme
  registerLightTheme()
  registerDarkTheme()
}
