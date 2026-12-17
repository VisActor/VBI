import { beforeAll, describe, expect, test } from 'vitest'
import type { ListTableConstructorOptions } from '@visactor/vtable'
import { Builder, registerAll } from 'src/builder'
import { zTable, type Table, type TableProfile } from 'src/types'
import { formatProfileNumber, formatProfilePercent, translateProfileText } from 'src/pipeline/spec/table/pipes/profile'

beforeAll(registerAll)

const baseDataset = [
  { country: 'Afghanistan', status: 'Developing', year: 2015, life: 65, note: null },
  { country: 'Albania', status: 'Developed', year: 2014, life: 77.8, note: null },
]

const fullProfile: TableProfile = {
  rowCount: 100,
  columns: {
    country: {
      type: 'string',
      validCount: 100,
      missingCount: 0,
      distinctCount: 193,
      top: [
        { value: 'Afghanistan', count: 16 },
        { value: 'Albania', count: 16 },
        { value: 'Algeria', count: 16 },
      ],
      otherCount: 52,
    },
    status: {
      type: 'string',
      validCount: 95,
      missingCount: 5,
      distinctCount: 2,
      top: [
        { value: 'Developing', count: 80 },
        { value: 'Developed', count: 15 },
      ],
      otherCount: 0,
    },
    year: {
      type: 'number',
      validCount: 100,
      missingCount: 0,
      min: 2014,
      max: 2015,
      bins: [
        { min: 2014, max: 2014, count: 50 },
        { min: 2015, max: 2015, count: 50 },
      ],
    },
    life: {
      type: 'number',
      validCount: 90,
      missingCount: 10,
      min: 40,
      max: 85,
      bins: [
        { min: 40, max: 62.5, count: 30 },
        { min: 62.5, max: 85, count: 60 },
      ],
    },
    note: {
      type: 'unknown',
      validCount: 0,
      missingCount: 100,
    },
  },
}

describe('table profile schema and spec compilation', () => {
  test('validates TableProfile schema, preserves JSON round-trip, and rejects invalid inputs', () => {
    const parsed = zTable.parse({
      chartType: 'table',
      dataset: baseDataset,
      profile: {
        ...fullProfile,
        topK: 2,
        height: 80,
        showMissing: true,
      },
    })
    expect(parsed.profile?.rowCount).toBe(100)
    expect(parsed.profile?.columns.country.distinctCount).toBe(193)

    const nullParsed = zTable.parse({
      chartType: 'table',
      dataset: baseDataset,
      profile: null,
    })
    const specWithoutProfile = Builder.from(nullParsed as Table).build() as ListTableConstructorOptions
    expect(specWithoutProfile.frozenRowCount).toBeUndefined()
    expect(specWithoutProfile.customComputeRowHeight).toBeUndefined()

    for (const invalidProfile of [
      { rowCount: -1, columns: {} },
      { rowCount: 10, columns: {}, height: 0 },
      { rowCount: 10, columns: {}, topK: 0 },
      { rowCount: 10, columns: { a: { type: 'boolean', validCount: 1, missingCount: 0 } } },
    ]) {
      expect(zTable.safeParse({ chartType: 'table', dataset: baseDataset, profile: invalidProfile }).success).toBe(false)
    }
  })

  test('compiles numeric histograms with native VChart specs and category Top-K customRender', () => {
    const spec = Builder.from({
      chartType: 'table',
      dataset: baseDataset,
      dimensions: [
        { id: 'country', alias: 'Country' },
        { id: 'status', alias: 'Status' },
        { id: 'note', alias: 'Note' },
      ],
      measures: [
        { id: 'year', alias: 'Year' },
        { id: 'life', alias: 'Life expectancy' },
      ],
      profile: fullProfile,
      locale: 'zh-CN',
      theme: 'light',
    }).build() as ListTableConstructorOptions

    expect(spec.frozenRowCount).toBe(2)
    expect(spec.customComputeRowHeight?.({ row: 1, table: {} as any })).toBe(86)
    expect(spec.customComputeRowHeight?.({ row: 2, table: {} as any })).toBeUndefined()

    const columns = spec.columns as any[]
    const countryCol = columns.find((col) => col.field === 'country')
    const statusCol = columns.find((col) => col.field === 'status')
    const noteCol = columns.find((col) => col.field === 'note')
    const yearCol = columns.find((col) => col.field === 'year')
    const lifeCol = columns.find((col) => col.field === 'life')

    // Numeric columns render native VChart bars on row 1 and text on body rows
    expect(yearCol.chartModule).toBe('vchart')
    expect(yearCol.cellType({ row: 1 })).toBe('chart')
    expect(yearCol.cellType({ row: 2 })).toBe('text')
    expect(yearCol.aggregation.showOnTop).toBe(true)
    const yearValues = yearCol.aggregation.aggregationFun()
    expect(yearValues).toEqual([
      { bin: '2,014 · 50.00%', count: 50, kind: '有效值' },
      { bin: '2,015 · 50.00%', count: 50, kind: '有效值' },
    ])

    // Numeric column with missing values appends missing bar and supports VChart gradient + tooltip callbacks
    const lifeValues = lifeCol.aggregation.aggregationFun()
    expect(lifeValues).toHaveLength(3)
    expect(lifeValues[0].bin).toBe('40–62.5 · 30.00%')
    expect(lifeValues[2]).toEqual({ bin: '缺失值 · 10.00%', count: 10, kind: '缺失值' })
    const validFill = lifeCol.chartSpec.bar.style.fill({ kind: '有效值' })
    const missingFill = lifeCol.chartSpec.bar.style.fill({ kind: '缺失值' })
    expect(validFill.gradient).toBe('linear')
    expect(missingFill.stops[1].color).toBe('#c64a3f')
    expect(lifeCol.chartSpec.tooltip.dimension.title.value(lifeValues[0])).toBe('40–62.5 · 30.00%')
    expect(lifeCol.chartSpec.tooltip.dimension.content[0].key(lifeValues[0])).toBe('有效值')
    expect(lifeCol.chartSpec.tooltip.dimension.content[0].value(lifeValues[0])).toBe('30')
    expect(lifeCol.chartSpec.tooltip.dimension.content[0].value({})).toBe('')
    expect(lifeCol.chartSpec.tooltip.dimension.title.value(undefined)).toBe('')
    expect(lifeCol.chartSpec.tooltip.dimension.content[0].key(undefined)).toBe('有效值')

    // Category column customRender renders default on body rows and Top-K + Other N items on row 1
    expect(countryCol.minWidth).toBe(210)
    expect(yearCol.minWidth).toBe(132)
    expect(countryCol.customRender({ row: 2, col: 0, table: {} }).renderDefault).toBe(true)
    const narrowCountryRender = countryCol.customRender({
      row: 1,
      col: 0,
      rect: { width: 90, height: 86 },
      table: {},
    })
    expect(narrowCountryRender.elements).toHaveLength(3)
    expect(narrowCountryRender.elements.map((el: any) => el.text)).toEqual(['Afghanistan', 'Albania', '其他 191 项'])
    const countryRender = countryCol.customRender({
      row: 1,
      col: 0,
      rect: { width: 240, height: 86 },
      table: {},
    })
    expect(countryRender.renderDefault).toBe(false)
    const countryTexts = countryRender.elements.map((el: any) => el.text)
    expect(countryTexts).toContain('Afghanistan')
    expect(countryTexts).toContain('Albania')
    expect(countryTexts).toContain('其他 191 项')
    expect(countryTexts).toContain('68 行 · 68.00%')

    // Category column with 2 items + missing fits all 3 lines directly without collapsing into Other
    const statusRender = statusCol.customRender({
      row: 1,
      col: 1,
      table: { getCellRect: () => ({ width: 220, height: 86 }) },
    })
    const statusTexts = statusRender.elements.map((el: any) => el.text)
    expect(statusTexts).toContain('Developing')
    expect(statusTexts).toContain('Developed')
    expect(statusTexts).toContain('缺失值')

    // Unknown column with missing values shows missing summary
    const noteRender = noteCol.customRender({
      row: 1,
      col: 2,
      rect: { width: 180, height: 86 },
      table: {},
    })
    expect(noteRender.elements.map((el: any) => el.text)).toContain('缺失值')

    // Copy handler returns readable summary for profile row and undefined fallback for body rows
    expect(spec.keyboardOptions?.getCopyCellValue?.value?.(0, 1)).toContain('Afghanistan')
    expect(spec.keyboardOptions?.getCopyCellValue?.value?.(4, 1)).toContain('40–85')
    expect(spec.keyboardOptions?.getCopyCellValue?.value?.(0, 2)).toBeUndefined()

    // Style callback applies profile row background and preserves body alignment
    expect(yearCol.style({ row: 1 })).toMatchObject({ padding: 6, bgColor: '#f8f9fb' })
    expect(yearCol.style({ row: 2 })).toMatchObject({ textAlign: 'right' })
  })

  test('coexists with totals, progressbar bodyCellStyle, dark theme and en-US locale', () => {
    const spec = Builder.from({
      chartType: 'table',
      dataset: baseDataset,
      dimensions: [{ id: 'country', alias: 'Country' }],
      measures: [{ id: 'life', alias: 'Life' }],
      totals: 'avg',
      bodyCellStyle: {
        selector: { field: 'life' },
        enableProgressBar: true,
      },
      profile: {
        ...fullProfile,
        height: 92,
        topK: 1,
        showMissing: false,
      },
      theme: 'dark',
      locale: 'en-US',
    }).build() as ListTableConstructorOptions

    expect(spec.frozenRowCount).toBe(2)
    expect(spec.bottomFrozenRowCount).toBe(1)
    expect(spec.customComputeRowHeight?.({ row: 1, table: {} as any })).toBe(92)

    const columns = spec.columns as any[]
    const countryCol = columns[0]
    const lifeCol = columns[1]

    // Preserves both top profile aggregation and bottom totals aggregation
    expect(Array.isArray(lifeCol.aggregation)).toBe(true)
    expect(lifeCol.aggregation).toHaveLength(2)
    expect(lifeCol.aggregation[0].showOnTop).toBe(true)
    expect(lifeCol.aggregation[1].showOnTop).toBe(false)

    // Preserves progressbar on body rows and uses chart on profile row 1
    expect(lifeCol.cellType({ row: 1 })).toBe('chart')
    expect(lifeCol.cellType({ row: 2 })).toBe('progressbar')
    // showMissing: false excludes missing bar
    expect(lifeCol.aggregation[0].aggregationFun()).toHaveLength(2)
    // Dark theme tooltip and background
    expect(lifeCol.chartSpec.tooltip.style.panel.backgroundColor).toBe('#1f2329')
    expect(lifeCol.style({ row: 1 })).toMatchObject({ bgColor: '#2c2f34', padding: 6 })

    // en-US category text with topK = 1
    const countryRender = countryCol.customRender({
      row: 1,
      col: 0,
      rect: { width: 220, height: 92 },
      table: {},
    })
    const texts = countryRender.elements.map((el: any) => el.text)
    expect(texts).toContain('Other 192 items')
    expect(texts).toContain('84 rows · 84.00%')
  })

  test('supports multi-level headers and collapses 3+ categories with missing into Other N items + Missing', () => {
    const spec = Builder.from({
      chartType: 'table',
      dataset: baseDataset,
      dimensions: [
        {
          id: 'geo',
          alias: 'Geo',
          children: [{ id: 'country', alias: 'Country' }],
        },
      ],
      measures: [
        {
          id: 'metrics',
          alias: 'Metrics',
          children: [{ id: 'life', alias: 'Life' }],
        },
      ],
      profile: {
        rowCount: 100,
        columns: {
          country: {
            type: 'string',
            validCount: 90,
            missingCount: 10,
            distinctCount: 5,
            top: [
              { value: 'Afghanistan', count: 40 },
              { value: 'Albania', count: 20 },
              { value: 'Algeria', count: 15 },
            ],
            otherCount: 15,
          },
          life: fullProfile.columns.life,
        },
      },
      locale: 'zh-CN',
    }).build() as ListTableConstructorOptions

    // 2-level header => profile row is index 2, frozenRowCount is 3
    expect(spec.frozenRowCount).toBe(3)
    expect(spec.customComputeRowHeight?.({ row: 2, table: {} as any })).toBe(86)

    const columns = spec.columns as any[]
    const countryCol = columns[0].columns[0]
    const lifeCol = columns[1].columns[0]
    expect(lifeCol.cellType({ row: 2 })).toBe('chart')
    expect(lifeCol.cellType({ row: 3 })).toBe('text')

    const countryRender = countryCol.customRender({
      row: 2,
      col: 0,
      rect: { width: 220, height: 86 },
      table: {},
    })
    const texts = countryRender.elements.map((el: any) => el.text)
    expect(texts).toContain('Afghanistan')
    expect(texts).toContain('其他 4 项')
    expect(texts).toContain('缺失值')
  })

  test('handles empty datasets, constant numeric columns, missing-only columns, and unknown/unmatched columns safely', () => {
    const emptyProfile: TableProfile = {
      rowCount: 0,
      columns: {
        numEmpty: { type: 'number', validCount: 0, missingCount: 0, bins: [] },
        catEmpty: { type: 'string', validCount: 0, missingCount: 0, top: [], otherCount: 0 },
      },
    }
    const emptySpec = Builder.from({
      chartType: 'table',
      dataset: [],
      dimensions: [{ id: 'catEmpty' }, { id: 'unlisted' }],
      measures: [{ id: 'numEmpty' }],
      profile: emptyProfile,
      locale: 'en-US',
    }).build() as ListTableConstructorOptions

    const [catCol, unlistedCol, numCol] = emptySpec.columns as any[]
    expect(numCol.chartSpec).toBeUndefined()
    expect(numCol.aggregation.aggregationFun()).toBe('No records')
    expect(numCol.customRender({ row: 1, col: 2, rect: { width: 160, height: 86 }, table: {} }).elements[0].text).toBe(
      'No records',
    )
    expect(catCol.aggregation.aggregationFun()).toBe('No records')
    expect(unlistedCol.aggregation.aggregationFun()).toBe('No records')

    // Missing-only numeric column + constant numeric column + string without distinctCount + unknown without missing
    const edgeProfile: TableProfile = {
      rowCount: 10,
      columns: {
        missingOnly: { type: 'number', validCount: 0, missingCount: 10, bins: [] },
        constant: { type: 'number', validCount: 10, missingCount: 0, min: 5, max: 5, bins: [{ min: 5, max: 5, count: 10 }] },
        noDistinct: {
          type: 'string',
          validCount: 10,
          missingCount: 0,
          top: [{ value: 'A', count: 6 }],
          otherCount: 4,
        },
        allFit: {
          type: 'string',
          validCount: 10,
          missingCount: 0,
          top: [
            { value: 'X', count: 7 },
            { value: 'Y', count: 3 },
          ],
          otherCount: 0,
        },
        unknownEmpty: { type: 'unknown', validCount: 0, missingCount: 0 },
        stringEmpty: { type: 'string', validCount: 0, missingCount: 0, top: [], otherCount: 0 },
      },
    }
    const edgeSpec = Builder.from({
      chartType: 'table',
      dataset: [{ noDistinct: 'A', allFit: 'X', unknownEmpty: null, stringEmpty: null, missingOnly: null, constant: 5 }],
      dimensions: [{ id: 'noDistinct' }, { id: 'allFit' }, { id: 'unknownEmpty' }, { id: 'stringEmpty' }],
      measures: [{ id: 'missingOnly' }, { id: 'constant' }],
      profile: edgeProfile,
      locale: 'zh-CN',
    }).build() as ListTableConstructorOptions

    const edgeCols = edgeSpec.columns as any[]
    const missingOnlyCol = edgeCols.find((c) => c.field === 'missingOnly')
    const constantCol = edgeCols.find((c) => c.field === 'constant')
    const noDistinctCol = edgeCols.find((c) => c.field === 'noDistinct')
    const allFitCol = edgeCols.find((c) => c.field === 'allFit')
    const unknownEmptyCol = edgeCols.find((c) => c.field === 'unknownEmpty')
    const stringEmptyCol = edgeCols.find((c) => c.field === 'stringEmpty')

    expect(missingOnlyCol.chartSpec.color).toEqual(['#c64a3f'])
    expect(constantCol.aggregation.aggregationFun()).toEqual([{ bin: '5 · 100.00%', count: 10, kind: '有效值' }])
    expect(edgeSpec.keyboardOptions?.getCopyCellValue?.value?.(5, 1)).toContain('5;')
    expect(noDistinctCol.aggregation.aggregationFun()).toContain('其他:')
    expect(allFitCol.aggregation.aggregationFun()).toBe('X: 7 行 · 70.00%; Y: 3 行 · 30.00%')
    expect(unknownEmptyCol.aggregation.aggregationFun()).toBe('暂无记录')
    expect(stringEmptyCol.aggregation.aggregationFun()).toBe('暂无记录')

    // Helper edge formatting
    expect(formatProfileNumber(Number.NaN, 'en-US')).toBe('—')
    expect(formatProfilePercent(0, 0)).toBe('0.00%')
    expect(translateProfileText('untranslated-key', 'en-US')).toBe('untranslated-key')
  })
})
