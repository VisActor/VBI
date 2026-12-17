import { z } from 'zod'
import { zLocale } from '../../i18n'
import {
  zBackgroundColor,
  zColor,
  zDataset,
  zDimensions,
  zLabel,
  zLegend,
  zMeasures,
  zPage,
  zTheme,
  zColumnWidths,
  zTooltip,
} from '../../properties'

export const zHierarchySankey = z.object({
  chartType: z.literal('hierarchySankey'),
  dataset: zDataset.nullish(),
  dimensions: zDimensions.nullish(),
  measures: zMeasures.nullish(),
  page: zPage.nullish(),

  backgroundColor: zBackgroundColor.nullish(),
  color: zColor.nullish(),
  label: zLabel.nullish(),
  legend: zLegend.nullish(),
  tooltip: zTooltip.nullish(),
  columnWidths: zColumnWidths.nullish(),
  theme: zTheme.nullish(),
  locale: zLocale.nullish(),
})
