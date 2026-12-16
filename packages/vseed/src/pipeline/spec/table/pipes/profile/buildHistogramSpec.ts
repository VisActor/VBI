import tinycolor from 'tinycolor2'
import { translateMap } from 'src/i18n/i18nData'
import type { Locale, TableColumnProfile } from 'src/types'

export interface ProfileThemeColors {
  barColor: string
  missingColor: string
  textColor: string
  mutedColor: string
  backgroundColor: string
  fontFamily?: string
}

export interface HistogramDatum {
  bin: string
  count: number
  kind: string
}

export interface NumericProfileRender {
  chartSpec?: Record<string, unknown>
  dataValues: HistogramDatum[]
  copyText: string
}

export const translateProfileText = (key: string, locale: Locale): string => translateMap[key]?.[locale] ?? key

export const formatProfileNumber = (value: number, locale: Locale): string =>
  Number.isFinite(value) ? new Intl.NumberFormat(locale, { maximumSignificantDigits: 4 }).format(value) : '—'

export const formatProfilePercent = (count: number, total: number): string =>
  total > 0 ? `${((count / total) * 100).toFixed(2)}%` : '0.00%'

const createVerticalGradient = (color: string) => ({
  gradient: 'linear' as const,
  x0: 0,
  y0: 1,
  x1: 0,
  y1: 0,
  stops: [
    { offset: 0, color: tinycolor(color).setAlpha(0.08).toRgbString() },
    { offset: 1, color },
  ],
})

export const buildHistogramSpec = (
  column: TableColumnProfile,
  rowCount: number,
  showMissing: boolean,
  locale: Locale,
  colors: ProfileThemeColors,
): NumericProfileRender => {
  const validLabel = translateProfileText('有效值', locale)
  const missingLabel = translateProfileText('缺失值', locale)
  const noRecordsLabel = translateProfileText('暂无记录', locale)
  const noValidLabel = translateProfileText('无有效数值', locale)
  const rowUnit = translateProfileText('行', locale)

  const bins = column.bins ?? []
  const dataValues: HistogramDatum[] = bins.map((bin) => {
    const label =
      bin.min === bin.max
        ? formatProfileNumber(bin.min, locale)
        : `${formatProfileNumber(bin.min, locale)}–${formatProfileNumber(bin.max, locale)}`
    return {
      bin: `${label} · ${formatProfilePercent(bin.count, rowCount)}`,
      count: bin.count,
      kind: validLabel,
    }
  })

  const includeMissingBar = showMissing && column.missingCount > 0
  if (includeMissingBar) {
    dataValues.push({
      bin: `${missingLabel} · ${formatProfilePercent(column.missingCount, rowCount)}`,
      count: column.missingCount,
      kind: missingLabel,
    })
  }

  const hasRange = typeof column.min === 'number' && typeof column.max === 'number' && Number.isFinite(column.min)
  const rangeText = hasRange
    ? column.min === column.max
      ? formatProfileNumber(column.min!, locale)
      : `${formatProfileNumber(column.min!, locale)}–${formatProfileNumber(column.max!, locale)}`
    : noValidLabel
  const missingSummary = `${missingLabel} ${new Intl.NumberFormat(locale).format(column.missingCount)} ${rowUnit} (${formatProfilePercent(column.missingCount, rowCount)})`
  const copyText = rowCount > 0 ? `${rangeText}; ${missingSummary}` : noRecordsLabel

  if (rowCount <= 0 || dataValues.length === 0) {
    return {
      chartSpec: undefined,
      dataValues: [],
      copyText,
    }
  }

  const hasValidBins = bins.length > 0
  const isDark = tinycolor(colors.backgroundColor).isDark()
  const formatCount = (datum?: { count?: number }) =>
    typeof datum?.count === 'number' ? new Intl.NumberFormat(locale).format(datum.count) : ''

  const tooltipSection = {
    title: { value: (datum?: { bin?: string }) => datum?.bin ?? '' },
    content: [
      {
        key: (datum?: { kind?: string }) => datum?.kind ?? validLabel,
        value: formatCount,
      },
    ],
  }

  const chartSpec: Record<string, unknown> = {
    type: 'bar',
    background: 'transparent',
    padding: { top: 4, right: 4, bottom: 4, left: 4 },
    data: {
      id: 'data',
      values: dataValues,
    },
    xField: 'bin',
    yField: 'count',
    seriesField: 'kind',
    color: hasValidBins ? [colors.barColor, colors.missingColor] : [colors.missingColor],
    axes: [
      { orient: 'bottom', type: 'band', visible: false },
      { orient: 'left', type: 'linear', visible: false, zero: true },
    ],
    legends: [{ visible: false }],
    label: { visible: false },
    animation: false,
    crosshair: {
      xField: {
        visible: true,
        line: {
          type: 'rect',
          style: {
            fill: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
          },
        },
      },
    },
    bar: {
      style: {
        cornerRadius: [2, 2, 0, 0],
        lineWidth: 0,
        fill: (datum?: { kind?: string }) =>
          createVerticalGradient(datum?.kind === missingLabel ? colors.missingColor : colors.barColor),
      },
    },
    tooltip: {
      visible: true,
      renderMode: 'html',
      confine: false,
      parentElement: typeof document !== 'undefined' ? document.body : undefined,
      dimension: tooltipSection,
      mark: tooltipSection,
      style: {
        panel: {
          backgroundColor: isDark ? '#1f2329' : '#ffffff',
          border: {
            color: isDark ? '#3a3f47' : '#e5e7eb',
            width: 1,
            radius: 6,
          },
        },
        titleLabel: {
          fontColor: colors.textColor,
          fontSize: 12,
          fontWeight: 'bold',
        },
        keyLabel: {
          fontColor: colors.mutedColor,
          fontSize: 12,
        },
        valueLabel: {
          fontColor: colors.textColor,
          fontSize: 12,
        },
      },
    },
  }

  return {
    chartSpec,
    dataValues,
    copyText,
  }
}
