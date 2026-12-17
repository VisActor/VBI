import { z } from 'zod'

const zColumnDimensionValues = z.record(z.string().min(1), z.union([z.string(), z.number()]))

export const zColumnWidth = z.union([
  z.strictObject({
    field: z.string().min(1),
    columns: zColumnDimensionValues.optional(),
    width: z.number().positive(),
  }),
  z.strictObject({
    columns: zColumnDimensionValues,
    width: z.number().positive(),
  }),
  z.strictObject({
    role: z.literal('indicatorHeader'),
    width: z.number().positive(),
  }),
])

export const zColumnWidths = z.array(zColumnWidth)
