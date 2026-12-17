import type { ColumnWidthByPath, ColumnWidths, Measures } from 'src/types'

export type VTableDimensionPathItem = { dimensionKey: string; value: string | number } | { indicatorKey: string }

export type VTableColumnWidthConfigItem = {
  dimensions: VTableDimensionPathItem[]
  width: number
}

export function resolveFieldColumnWidth(
  fieldId: string,
  columnWidths?: ColumnWidths,
  fallbackWidth?: number | 'auto',
): number | 'auto' | undefined {
  return columnWidths?.byField?.[fieldId] ?? fallbackWidth
}

export function buildIndicatorHeaderColWidth(
  rowDimensionCount: number,
  indicatorHeaderWidth?: number,
): (number | 'auto')[] | undefined {
  if (indicatorHeaderWidth == null) {
    return undefined
  }
  return [...Array.from({ length: rowDimensionCount }, () => 'auto' as const), indicatorHeaderWidth]
}

export function buildPivotTableColumnWidthConfig(
  byPath: ColumnWidthByPath[] | undefined,
  indicatorsAsCol: boolean,
): VTableColumnWidthConfigItem[] | undefined {
  if (!byPath?.length) {
    return undefined
  }

  const config: VTableColumnWidthConfigItem[] = []
  for (const item of byPath) {
    const hasMeasure = item.path.some((segment) => 'measureId' in segment)
    if (!indicatorsAsCol && hasMeasure) {
      continue
    }

    const dimensions: VTableDimensionPathItem[] = item.path.map((segment) =>
      'dimensionId' in segment
        ? { dimensionKey: segment.dimensionId, value: segment.value }
        : { indicatorKey: segment.measureId },
    )
    config.push({ dimensions, width: item.width })
  }

  return config.length > 0 ? config : undefined
}

export function buildPivotChartColumnWidthConfig(
  byPath: ColumnWidthByPath[] | undefined,
  options: {
    indicatorsAsCol: boolean
    indicators: Array<{ indicatorKey: string }>
    reshapeMeasures?: Measures[]
  },
): VTableColumnWidthConfigItem[] | undefined {
  if (!byPath?.length) {
    return undefined
  }

  const { indicatorsAsCol, indicators, reshapeMeasures } = options
  const config: VTableColumnWidthConfigItem[] = []

  for (const item of byPath) {
    const dimensionItems: VTableDimensionPathItem[] = []
    const measureIds: string[] = []

    for (const segment of item.path) {
      if ('dimensionId' in segment) {
        dimensionItems.push({ dimensionKey: segment.dimensionId, value: segment.value })
      } else {
        measureIds.push(segment.measureId)
      }
    }

    if (!indicatorsAsCol) {
      if (measureIds.length > 0) {
        continue
      }
      config.push({ dimensions: dimensionItems, width: item.width })
      continue
    }

    if (measureIds.length > 1) {
      continue
    }

    if (measureIds.length === 1) {
      const targetMeasureId = measureIds[0]
      const matchedIndex = indicators.findIndex(
        (indicator, idx) =>
          indicator.indicatorKey === targetMeasureId ||
          Boolean(reshapeMeasures?.[idx]?.some((m) => m.id === targetMeasureId)),
      )
      if (matchedIndex < 0) {
        continue
      }
      config.push({
        dimensions: [...dimensionItems, { indicatorKey: indicators[matchedIndex].indicatorKey }],
        width: item.width,
      })
      continue
    }

    for (const indicator of indicators) {
      config.push({
        dimensions: [...dimensionItems, { indicatorKey: indicator.indicatorKey }],
        width: item.width,
      })
    }
  }

  return config.length > 0 ? config : undefined
}
