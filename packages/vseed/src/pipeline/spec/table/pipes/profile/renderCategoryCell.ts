import type { TYPES } from '@visactor/vtable'
import type { Locale, TableColumnProfile } from 'src/types'
import { formatProfilePercent, translateProfileText, type ProfileThemeColors } from './buildHistogramSpec'

export interface CategoryProfileLine {
  label: string
  value: string
  missing?: boolean
}

export interface CategoryProfileRender {
  lines: CategoryProfileLine[]
  copyText: string
  customRender: TYPES.ICustomRender
}

const formatOtherLabel = (otherItemCount: number | undefined, locale: Locale): string => {
  const other = translateProfileText('其他', locale)
  if (typeof otherItemCount !== 'number' || otherItemCount <= 0) {
    return other
  }
  const itemUnit = translateProfileText('项', locale)
  return `${other} ${new Intl.NumberFormat(locale).format(otherItemCount)} ${itemUnit}`
}

export const buildCategoryLines = (
  column: TableColumnProfile | undefined,
  rowCount: number,
  topK: number | undefined,
  showMissing: boolean,
  locale: Locale,
): { lines: CategoryProfileLine[]; copyText: string } => {
  const noRecordsLabel = translateProfileText('暂无记录', locale)
  const missingLabel = translateProfileText('缺失值', locale)
  const rowUnit = translateProfileText('行', locale)
  const formatCount = (n: number) => `${new Intl.NumberFormat(locale).format(n)} ${rowUnit}`

  if (!column || rowCount <= 0) {
    return {
      lines: [{ label: noRecordsLabel, value: '' }],
      copyText: noRecordsLabel,
    }
  }

  const missingCount = showMissing ? column.missingCount : 0
  const hasMissing = missingCount > 0

  if (column.type === 'unknown') {
    const lines: CategoryProfileLine[] = hasMissing
      ? [
          {
            label: missingLabel,
            value: `${formatCount(missingCount)} · ${formatProfilePercent(missingCount, rowCount)}`,
            missing: true,
          },
        ]
      : [{ label: noRecordsLabel, value: '' }]
    return {
      lines,
      copyText: lines.map((line) => (line.value ? `${line.label}: ${line.value}` : line.label)).join('; '),
    }
  }

  const top = column.top ?? []
  const maxTotalLines = 3
  const reservedForMissing = hasMissing ? 1 : 0
  const availableValidSlots = Math.max(1, maxTotalLines - reservedForMissing)
  const hasPrecomputedOther = (column.otherCount ?? 0) > 0
  const configuredTopK = topK ?? (hasMissing ? 1 : 2)
  const fitsAllWithoutOther =
    !hasPrecomputedOther && top.length <= availableValidSlots && (topK === undefined || top.length <= topK)
  const take = fitsAllWithoutOther
    ? top.length
    : Math.min(top.length, Math.max(1, Math.min(configuredTopK, availableValidSlots - 1 || 1)))

  const visible = top.slice(0, take)
  const visibleSum = visible.reduce((sum, item) => sum + item.count, 0)
  const remainingCount = Math.max(0, column.validCount - visibleSum)
  const otherItemCount =
    typeof column.distinctCount === 'number'
      ? Math.max(0, column.distinctCount - visible.length)
      : top.length > visible.length && !hasPrecomputedOther
        ? top.length - visible.length
        : undefined

  const lines: CategoryProfileLine[] = visible.map((item) => ({
    label: item.value,
    value: `${formatCount(item.count)} · ${formatProfilePercent(item.count, rowCount)}`,
  }))

  if (remainingCount > 0) {
    lines.push({
      label: formatOtherLabel(otherItemCount, locale),
      value: `${formatCount(remainingCount)} · ${formatProfilePercent(remainingCount, rowCount)}`,
    })
  }

  if (hasMissing) {
    lines.push({
      label: missingLabel,
      value: `${formatCount(missingCount)} · ${formatProfilePercent(missingCount, rowCount)}`,
      missing: true,
    })
  }

  if (lines.length === 0) {
    lines.push({ label: noRecordsLabel, value: '' })
  }

  const copyText = lines.map((line) => (line.value ? `${line.label}: ${line.value}` : line.label)).join('; ')
  return { lines, copyText }
}

export const createCategoryCustomRender = (
  lines: CategoryProfileLine[],
  profileRow: number,
  profileHeight: number,
  colors: ProfileThemeColors,
): TYPES.ICustomRender => {
  return (args) => {
    if (args.row !== profileRow) {
      return {
        elements: [],
        expectedHeight: 0,
        expectedWidth: 0,
        renderDefault: true,
      }
    }

    const rect = args.rect ?? args.table.getCellRect(args.col, args.row)
    const width = rect.width
    const padX = 8
    const lineHeight = 22
    const totalTextHeight = lines.length * lineHeight
    const startY = Math.max(16, Math.round((profileHeight - totalTextHeight) / 2 + lineHeight / 2))

    return {
      renderDefault: false,
      expectedHeight: profileHeight,
      expectedWidth: width,
      elements: lines.flatMap((line, index) => {
        const y = startY + index * lineHeight
        const labelColor = line.missing ? colors.missingColor : colors.textColor
        const valueColor = line.missing ? colors.missingColor : colors.mutedColor

        if (!line.value) {
          return [
            {
              type: 'text' as const,
              x: padX,
              y,
              text: line.label,
              fontSize: 11,
              fontFamily: colors.fontFamily,
              fill: colors.mutedColor,
              textBaseline: 'middle' as const,
              ellipsis: true,
              maxLineWidth: Math.max(24, width - padX * 2),
            },
          ]
        }

        const innerWidth = Math.max(0, width - padX * 2)
        if (innerWidth < 110) {
          return [
            {
              type: 'text' as const,
              x: padX,
              y,
              text: line.label,
              fontSize: 11,
              fontFamily: colors.fontFamily,
              fill: labelColor,
              textBaseline: 'middle' as const,
              ellipsis: true,
              maxLineWidth: Math.max(20, innerWidth),
            },
          ]
        }

        const gap = 8
        const valueWidth = Math.min(132, Math.floor(innerWidth * 0.58))
        const labelMaxWidth = Math.max(24, innerWidth - valueWidth - gap)

        return [
          {
            type: 'text' as const,
            x: padX,
            y,
            text: line.label,
            fontSize: 11,
            fontFamily: colors.fontFamily,
            fill: labelColor,
            textBaseline: 'middle' as const,
            ellipsis: true,
            maxLineWidth: labelMaxWidth,
          },
          {
            type: 'text' as const,
            x: width - padX,
            y,
            text: line.value,
            fontSize: 11,
            fontFamily: colors.fontFamily,
            fill: valueColor,
            textBaseline: 'middle' as const,
            textAlign: 'right' as const,
            ellipsis: true,
            maxLineWidth: valueWidth,
          },
        ]
      }),
    }
  }
}
