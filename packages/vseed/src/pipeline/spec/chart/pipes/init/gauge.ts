import type { IGaugeChartSpec } from '@visactor/vchart'
import type { GaugeConfig, VChartSpecPipe } from 'src/types'
import { getGaugeGeometry, isSemiCircleGauge } from '../markStyle/gaugeGeometryUtils'

export const GAUGE_SERIES_ID = 'vseed_gauge_series'

export const initGauge: VChartSpecPipe = (spec, context) => {
  const result = { ...spec } as IGaugeChartSpec
  const { advancedVSeed } = context
  const { datasetReshapeInfo } = advancedVSeed
  const { foldInfo } = datasetReshapeInfo[0]
  const config = (advancedVSeed.config[advancedVSeed.chartType] ?? {}) as GaugeConfig
  const { startAngle, endAngle } = getGaugeGeometry(config)

  result.type = 'gauge'
  result.valueField = foldInfo.measureValue
  result.padding = 0
  result.region = [{ clip: true }]
  result.animation = true

  if (isSemiCircleGauge(startAngle, endAngle)) {
    result.centerY = '72%'
    result.layoutRadius = 'auto'
  }

  return result
}

export const initGaugeSegment: VChartSpecPipe = initGauge
