import type { IGaugeChartSpec } from '@visactor/vchart'
import type { GaugeConfig, VChartSpecPipe } from 'src/types'
import { getColorField, isLinearColor } from '../color/colorAdapter'
import { GAUGE_SERIES_ID } from '../init/gauge'

export const gaugeProgress: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { datasetReshapeInfo } = advancedVSeed
  const config = advancedVSeed.config[advancedVSeed.chartType] as GaugeConfig
  const { id, foldInfo, unfoldInfo } = datasetReshapeInfo[0]
  const categoryField = isLinearColor(advancedVSeed, vseed) ? unfoldInfo.encodingDetail : unfoldInfo.encodingColorId
  const trackEnable = config.track?.enable !== false
  const trackStyle = {
    fill: config.track?.color as string | undefined,
    fillOpacity: config.track?.opacity ?? 1,
  }

  return {
    ...spec,
    gauge: {
      id: GAUGE_SERIES_ID,
      type: 'circularProgress',
      dataId: id,
      categoryField,
      radiusField: categoryField,
      valueField: foldInfo.measureValue,
      seriesField: getColorField(advancedVSeed, vseed),
      stack: false,
      clamp: true,
      roundCap: config.roundCap ?? false,
      cornerRadius: config.cornerRadius as number | undefined,
      hover: true,
      progress: {
        state: {
          hover: {
            fillOpacity: 1,
          },
          hover_reverse: {
            fillOpacity: 0.35,
          },
        },
      },
      track: {
        visible: trackEnable,
        style: trackStyle,
      },
    },
  } as unknown as IGaugeChartSpec
}
