import { GAUGE_CUMULATIVE_VALUE_FIELD, GAUGE_STACK_RING_FIELD } from 'src/pipeline/utils/constant'
import type { AdvancedPipe, Datum } from 'src/types'

const GAUGE_STACK_RING_VALUE = '__ring__'

const attachCumulativeSegmentRows = (rows: Datum[], valueField: string, pivotFields: string[]): Datum[] => {
  const runningByCell = new Map<string, number>()
  return rows.map((row) => {
    const cellKey = pivotFields.map((field) => String(row?.[field] ?? '')).join('\u0000')
    const raw = Number(row?.[valueField])
    const prev = runningByCell.get(cellKey) ?? 0
    const next = prev + (Number.isFinite(raw) && raw > 0 ? raw : 0)
    runningByCell.set(cellKey, next)
    return {
      ...row,
      [GAUGE_STACK_RING_FIELD]: GAUGE_STACK_RING_VALUE,
      [GAUGE_CUMULATIVE_VALUE_FIELD]: next,
    }
  })
}

export const attachGaugeSegmentFields: AdvancedPipe = (advancedVSeed) => {
  const rows = advancedVSeed.dataset as Datum[]
  if (!Array.isArray(rows) || rows.length === 0) {
    return advancedVSeed
  }
  return {
    ...advancedVSeed,
    dataset: rows.map((row) => ({
      ...row,
      [GAUGE_STACK_RING_FIELD]: GAUGE_STACK_RING_VALUE,
    })),
  }
}

export const attachPivotGaugeSegmentFields: AdvancedPipe = (advancedVSeed) => {
  const slices = advancedVSeed.dataset as Datum[][]
  if (!Array.isArray(slices) || slices.length === 0) {
    return advancedVSeed
  }
  const pivotFields = [...(advancedVSeed.encoding?.row ?? []), ...(advancedVSeed.encoding?.column ?? [])]
  return {
    ...advancedVSeed,
    dataset: slices.map((slice, idx) => {
      const valueField = advancedVSeed.datasetReshapeInfo?.[idx]?.foldInfo?.measureValue
      return valueField ? attachCumulativeSegmentRows(slice, valueField, pivotFields) : slice
    }),
  }
}
