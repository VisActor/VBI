import { z } from 'zod'
import { zLocale } from '../../i18n'

import {
  zBackgroundColor,
  zColor,
  zDataset,
  zDimensions,
  zEncoding,
  zLegend,
  zMeasures,
  zPieLabel,
  zTheme,
  zColumnWidths,
  zTooltip,
  zBrush,
  zPage,
  zPieLikeAnimation,
  zPieGeometry,
  zPieStyle,
  zCenterText,
} from '../../properties'

export const zDonut = z.object({
  chartType: z.literal('donut'),
  ...zPieGeometry.shape,
  pieStyle: zPieStyle.nullish(),
  centerText: zCenterText.nullish(),
  dataset: zDataset.nullish(),
  encoding: zEncoding.nullish(),
  dimensions: zDimensions.nullish(),
  measures: zMeasures.nullish(),
  page: zPage.nullish(),

  backgroundColor: zBackgroundColor.nullish(),
  color: zColor.nullish(),
  label: zPieLabel.nullish(),
  legend: zLegend.nullish(),
  tooltip: zTooltip.nullish(),
  brush: zBrush.nullish(),
  animation: zPieLikeAnimation.nullish(),
  columnWidths: zColumnWidths.nullish(),
  theme: zTheme.nullish(),
  locale: zLocale.nullish(),
})
