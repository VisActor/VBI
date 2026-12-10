import type { z } from 'zod'
import { zVBICalculation } from '../../queryDSL/calculation'
import { zVBIMeasureEncoding, zVBIMeasureFormat } from '../measures/measures'

export const zVBIChartCalculation = zVBICalculation
  .extend({
    encoding: zVBIMeasureEncoding.optional(),
    format: zVBIMeasureFormat.optional(),
  })
  .strict()

export type VBIChartCalculation = z.infer<typeof zVBIChartCalculation>
