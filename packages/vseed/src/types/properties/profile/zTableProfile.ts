import { z } from 'zod'

export const zTableProfileBin = z.object({
  min: z.number(),
  max: z.number(),
  count: z.number().int().nonnegative(),
})

export const zTableProfileCategoryItem = z.object({
  value: z.string(),
  count: z.number().int().nonnegative(),
})

export const zTableColumnProfile = z.object({
  type: z.enum(['number', 'string', 'unknown']),
  validCount: z.number().int().nonnegative(),
  missingCount: z.number().int().nonnegative(),
  min: z.number().optional(),
  max: z.number().optional(),
  bins: z.array(zTableProfileBin).optional(),
  distinctCount: z.number().int().nonnegative().optional(),
  top: z.array(zTableProfileCategoryItem).optional(),
  otherCount: z.number().int().nonnegative().optional(),
})

export const zTableProfile = z.object({
  rowCount: z.number().int().nonnegative(),
  columns: z.record(z.string(), zTableColumnProfile),
  topK: z.number().int().positive().nullish(),
  height: z.number().positive().nullish(),
  showMissing: z.boolean().nullish(),
})
