import { z } from 'zod'
import { zLocale } from '../../i18n'
import {
  zBackgroundColor,
  zColor,
  zDataset,
  zDimensions,
  zLabel,
  zMeasures,
  zPage,
  zTheme,
  zColumnWidths,
  zTooltip,
} from '../../properties'

export const zSunburst = z.object({
  chartType: z.literal('sunburst'),
  dataset: zDataset.nullish(),
  dimensions: zDimensions.nullish(),
  measures: zMeasures.nullish(),
  page: zPage.nullish(),

  backgroundColor: zBackgroundColor.nullish(),
  color: zColor.nullish(),
  label: zLabel.nullish(),
  tooltip: zTooltip.nullish(),
  columnWidths: zColumnWidths.nullish(),
  theme: zTheme.nullish(),
  locale: zLocale.nullish(),
})
