import type { ColumnDefine, ListTableConstructorOptions, TYPES } from '@visactor/vtable'
import type { ListTableSpecPipe, Locale, Table, TableConfig, TableProfile } from 'src/types'
import { buildHistogramSpec, type ProfileThemeColors } from './buildHistogramSpec'
import { buildCategoryLines, createCategoryCustomRender } from './renderCategoryCell'

const DEFAULT_PROFILE_ROW_HEIGHT = 86
const MIN_NUMERIC_PROFILE_COL_WIDTH = 132
const MIN_CATEGORY_PROFILE_COL_WIDTH = 210

const resolveMinWidth = (existing: number | string | undefined, floor: number): number | string => {
  if (typeof existing === 'number') return Math.max(existing, floor)
  return existing ?? floor
}

type AggregationEntry = TYPES.Aggregation | TYPES.CustomAggregation
type CustomAggregation = TYPES.CustomAggregation
type ColumnWithChildren = ColumnDefine & { columns?: ColumnDefine[] }

const getHeaderDepth = (columns: ColumnDefine[] = []): number => {
  if (!columns.length) return 1
  return Math.max(
    ...columns.map((column) => {
      const children = (column as ColumnWithChildren).columns
      return children && children.length > 0 ? 1 + getHeaderDepth(children) : 1
    }),
  )
}

const mergeTopAggregation = (
  existing: AggregationEntry | AggregationEntry[] | undefined,
  topAggregation: CustomAggregation,
): AggregationEntry | AggregationEntry[] => {
  if (!existing) return topAggregation
  return Array.isArray(existing) ? [topAggregation, ...existing] : [topAggregation, existing]
}

const wrapColumnStyle = (
  existingStyle: ColumnDefine['style'],
  profileRow: number,
  backgroundColor: string,
  padding: number,
): ColumnDefine['style'] => {
  return (args: any) => {
    const baseStyle = typeof existingStyle === 'function' ? existingStyle(args) : existingStyle
    if (args.row === profileRow) {
      return {
        ...(baseStyle || {}),
        bgColor: backgroundColor,
        padding,
      }
    }
    return baseStyle || {}
  }
}

const resolveProfileColors = (themeConfig?: TableConfig): ProfileThemeColors => ({
  barColor: themeConfig?.profileBarColor || '#8D72F6',
  missingColor: themeConfig?.profileMissingColor || '#c64a3f',
  textColor: themeConfig?.bodyFontColor || '#141414',
  mutedColor: themeConfig?.profileMutedColor || '#64748b',
  backgroundColor: themeConfig?.profileBackgroundColor || themeConfig?.headerBackgroundColor || '#f8f9fb',
  fontFamily: themeConfig?.bodyFontFamily ?? undefined,
})

const mapColumnsWithProfile = (
  columns: ColumnDefine[],
  profile: TableProfile,
  profileRow: number,
  profileHeight: number,
  locale: Locale,
  colors: ProfileThemeColors,
  copyTexts: string[],
): ColumnDefine[] => {
  const showMissing = profile.showMissing !== false

  return columns.map((column) => {
    const withChildren = column as ColumnWithChildren
    if (withChildren.columns && withChildren.columns.length > 0) {
      return {
        ...column,
        columns: mapColumnsWithProfile(
          withChildren.columns,
          profile,
          profileRow,
          profileHeight,
          locale,
          colors,
          copyTexts,
        ),
      } as ColumnDefine
    }

    const field = String(column.field ?? '')
    const columnProfile = profile.columns[field]
    const existingCellType = (column as { cellType?: unknown }).cellType

    if (columnProfile?.type === 'number') {
      const histogram = buildHistogramSpec(columnProfile, profile.rowCount, showMissing, locale, colors)
      copyTexts.push(histogram.copyText)

      if (histogram.chartSpec) {
        const topAggregation: CustomAggregation = {
          aggregationType: 'CUSTOM' as CustomAggregation['aggregationType'],
          aggregationFun: () => histogram.dataValues,
          showOnTop: true,
        }

        const resolveCellType = (args: { row: number }) => {
          if (args.row === profileRow) return 'chart'
          if (typeof existingCellType === 'function') {
            return (existingCellType as (a: unknown) => string)(args)
          }
          return (existingCellType as string) || 'text'
        }

        return {
          ...column,
          minWidth: resolveMinWidth(column.minWidth, MIN_NUMERIC_PROFILE_COL_WIDTH),
          aggregation: mergeTopAggregation(column.aggregation, topAggregation),
          cellType: resolveCellType,
          chartModule: 'vchart',
          chartSpec: histogram.chartSpec,
          style: wrapColumnStyle(column.style, profileRow, colors.backgroundColor, 6),
        } as unknown as ColumnDefine
      }

      const emptyText = histogram.copyText
      const topAggregation: CustomAggregation = {
        aggregationType: 'CUSTOM' as CustomAggregation['aggregationType'],
        aggregationFun: () => emptyText,
        showOnTop: true,
      }
      const emptyLines = [{ label: emptyText, value: '' }]
      return {
        ...column,
        minWidth: resolveMinWidth(column.minWidth, MIN_NUMERIC_PROFILE_COL_WIDTH),
        aggregation: mergeTopAggregation(column.aggregation, topAggregation),
        customRender: createCategoryCustomRender(emptyLines, profileRow, profileHeight, colors),
        style: wrapColumnStyle(column.style, profileRow, colors.backgroundColor, 6),
      } as unknown as ColumnDefine
    }

    const category = buildCategoryLines(columnProfile, profile.rowCount, profile.topK ?? undefined, showMissing, locale)
    copyTexts.push(category.copyText)
    const topAggregation: CustomAggregation = {
      aggregationType: 'CUSTOM' as CustomAggregation['aggregationType'],
      aggregationFun: () => category.copyText,
      showOnTop: true,
    }

    return {
      ...column,
      minWidth: resolveMinWidth(column.minWidth, MIN_CATEGORY_PROFILE_COL_WIDTH),
      aggregation: mergeTopAggregation(column.aggregation, topAggregation),
      customRender: createCategoryCustomRender(category.lines, profileRow, profileHeight, colors),
      style: wrapColumnStyle(column.style, profileRow, colors.backgroundColor, 6),
    } as unknown as ColumnDefine
  })
}

export const tableColumnProfile: ListTableSpecPipe = (spec, context) => {
  const { vseed, advancedVSeed } = context
  const profile = (vseed as Table).profile

  if (!profile || !spec.columns?.length) {
    return spec
  }

  const locale: Locale = advancedVSeed.locale || 'zh-CN'
  const themeConfig = advancedVSeed.config?.[advancedVSeed.chartType] as TableConfig | undefined
  const colors = resolveProfileColors(themeConfig)
  const headerLevelCount = getHeaderDepth(spec.columns)
  const profileRow = headerLevelCount
  const profileHeight = profile.height ?? DEFAULT_PROFILE_ROW_HEIGHT
  const copyTexts: string[] = []

  const updatedColumns = mapColumnsWithProfile(
    spec.columns,
    profile,
    profileRow,
    profileHeight,
    locale,
    colors,
    copyTexts,
  )

  const existingComputeHeight = spec.customComputeRowHeight
  const existingCopyValue = spec.keyboardOptions?.getCopyCellValue?.value

  return {
    ...spec,
    columns: updatedColumns,
    frozenRowCount: Math.max(spec.frozenRowCount ?? 0, headerLevelCount + 1),
    customComputeRowHeight: (args: { row: number; table: any }) => {
      if (args.row === profileRow) {
        return profileHeight
      }
      return existingComputeHeight?.(args)
    },
    keyboardOptions: {
      ...spec.keyboardOptions,
      getCopyCellValue: {
        ...spec.keyboardOptions?.getCopyCellValue,
        value: (col: number, row: number) => {
          if (row === profileRow && col >= 0 && col < copyTexts.length) {
            return copyTexts[col]
          }
          if (existingCopyValue) {
            return existingCopyValue(col, row)
          }
          return undefined as unknown as string
        },
      },
    },
  } as ListTableConstructorOptions
}
