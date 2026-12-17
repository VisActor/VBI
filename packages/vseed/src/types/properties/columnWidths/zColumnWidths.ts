import { z } from 'zod'

export const zColumnWidthPathItem = z.union([
  z.object({
    dimensionId: z.string().min(1),
    value: z.union([z.string(), z.number()]),
  }),
  z.object({
    measureId: z.string().min(1),
  }),
])

export const zColumnWidthByPath = z.object({
  path: z.array(zColumnWidthPathItem),
  width: z.number().positive(),
})

export const zColumnWidths = z.object({
  byField: z.record(z.string().min(1), z.number().positive()).optional(),
  indicatorHeaderWidth: z.number().positive().optional(),
  byPath: z.array(zColumnWidthByPath).optional(),
})
