import { beforeAll, describe, expect, it } from 'vitest'
import {
  Builder,
  registerAll,
  zColumnWidths,
  zPivotTable,
  zTable,
  zColumn,
  type VSeed,
  type ColumnWidths,
} from '@visactor/vseed'
import type {
  ListTableConstructorOptions,
  PivotChartConstructorOptions,
  PivotTableConstructorOptions,
} from '@visactor/vtable'
import { FoldYMeasureId } from 'src/dataReshape/constant'
import {
  buildIndicatorHeaderColWidth,
  buildPivotChartColumnWidthConfig,
  buildPivotTableColumnWidthConfig,
} from 'src/pipeline/utils'
import { pivotTableColumnWidths } from 'src/pipeline/spec/table/pipes/columns/pivotTableColumnWidths'
import { pivotColumnWidths } from 'src/pipeline/spec/chart/pipes/pivotChart/pivotColumnWidths'
import type { SpecPipelineContext } from 'src/types'

beforeAll(() => {
  registerAll()
})

describe('columnWidths schema and helpers', () => {
  it('validates valid columnWidths configs and rejects invalid widths or empty keys', () => {
    const valid: ColumnWidths = {
      byField: { customer_type: 96, sales: 140 },
      indicatorHeaderWidth: 110,
      byPath: [
        { path: [{ dimensionId: 'region', value: '华东' }, { measureId: 'sales' }], width: 200 },
        { path: [{ dimensionId: 'year', value: 2025 }], width: 160 },
        { path: [], width: 320 },
      ],
    }

    expect(zColumnWidths.parse(valid)).toEqual(valid)
    expect(zTable.parse({ chartType: 'table', columnWidths: valid }).columnWidths).toEqual(valid)
    expect(zPivotTable.parse({ chartType: 'pivotTable', columnWidths: valid }).columnWidths).toEqual(valid)
    expect(zColumn.parse({ chartType: 'column', columnWidths: valid }).columnWidths).toEqual(valid)

    expect(() => zColumnWidths.parse({ byField: { customer_type: 0 } })).toThrow()
    expect(() => zColumnWidths.parse({ byField: { '': 100 } })).toThrow()
    expect(() => zColumnWidths.parse({ indicatorHeaderWidth: -20 })).toThrow()
    expect(() => zColumnWidths.parse({ byPath: [{ path: [{ dimensionId: '', value: 'A' }], width: 100 }] })).toThrow()
    expect(() => zColumnWidths.parse({ byPath: [{ path: [{ measureId: 'sales' }], width: 0 }] })).toThrow()
  })

  it('handles helper edge cases cleanly', () => {
    expect(buildIndicatorHeaderColWidth(2, undefined)).toBeUndefined()
    expect(buildIndicatorHeaderColWidth(2, 120)).toEqual(['auto', 'auto', 120])

    expect(buildPivotTableColumnWidthConfig(undefined, true)).toBeUndefined()
    expect(buildPivotTableColumnWidthConfig([], true)).toBeUndefined()
    expect(
      buildPivotTableColumnWidthConfig(
        [{ path: [{ dimensionId: 'region', value: '华东' }, { measureId: 'sales' }], width: 180 }],
        false,
      ),
    ).toBeUndefined()

    expect(
      buildPivotChartColumnWidthConfig(undefined, { indicatorsAsCol: true, indicators: [{ indicatorKey: 'a' }] }),
    ).toBeUndefined()
    expect(
      buildPivotChartColumnWidthConfig(
        [{ path: [{ measureId: 'sales' }, { measureId: 'profit' }], width: 200 }],
        { indicatorsAsCol: true, indicators: [{ indicatorKey: 'sales' }] },
      ),
    ).toBeUndefined()
    expect(
      buildPivotChartColumnWidthConfig([{ path: [{ measureId: 'missing' }], width: 200 }], {
        indicatorsAsCol: true,
        indicators: [{ indicatorKey: 'sales' }],
      }),
    ).toBeUndefined()
  })
})

describe('table columnWidths', () => {
  it('applies byField over legacy field width and stays stable across reorder, add, and delete', () => {
    const columnWidths: ColumnWidths = {
      byField: {
        province: 140,
        sales: 180,
        deleted_field: 999,
      },
    }

    const baseDataset = [{ province: '浙江', city: '杭州', sales: 120, profit: 30 }]

    const spec = Builder.from({
      chartType: 'table',
      dataset: baseDataset,
      dimensions: [
        { id: 'city', width: 90 },
        { id: 'province', width: 80 },
      ],
      measures: [
        { id: 'profit', width: 100 },
        { id: 'sales', width: 110 },
      ],
      columnWidths,
    } as VSeed).build() as ListTableConstructorOptions

    const widthsByField = Object.fromEntries(
      (spec.columns ?? []).map((col: any) => [col.field, col.width]),
    )
    expect(widthsByField).toEqual({
      city: 90,
      province: 140,
      profit: 100,
      sales: 180,
    })

    // Reorder dimensions and add a new field without custom width -> widths stay bound to field IDs.
    const reorderedSpec = Builder.from({
      chartType: 'table',
      dataset: [{ province: '浙江', city: '杭州', area: '华东', sales: 120 }],
      dimensions: [{ id: 'province' }, { id: 'area' }, { id: 'city', width: 90 }],
      measures: [{ id: 'sales' }],
      columnWidths,
    } as VSeed).build() as ListTableConstructorOptions

    expect((reorderedSpec.columns ?? []).map((col: any) => [col.field, col.width])).toEqual([
      ['province', 140],
      ['area', 'auto'],
      ['city', 90],
      ['sales', 180],
    ])
  })
})

describe('pivotTable columnWidths', () => {
  const dataset = [
    { province: '浙江', city: '杭州', region: '华东', sales: 120, profit: 30 },
    { province: '北京', city: '北京', region: '华北', sales: 200, profit: 50 },
  ]

  it('applies byField, indicatorHeaderWidth (indicatorsAsCol=false), and dimension-only byPath', () => {
    const spec = Builder.from({
      chartType: 'pivotTable',
      dataset,
      dimensions: [
        { id: 'province', encoding: 'row', width: 80 },
        { id: 'city', encoding: 'row' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [
        { id: 'sales', width: 95 },
        { id: 'profit' },
      ],
      indicatorsAsCol: false,
      columnWidths: {
        byField: {
          province: 130,
          region: 150,
          sales: 145,
        },
        indicatorHeaderWidth: 115,
        byPath: [
          { path: [{ dimensionId: 'region', value: '华东' }], width: 210 },
          { path: [{ dimensionId: 'region', value: '华东' }, { measureId: 'sales' }], width: 260 },
        ],
      },
    } as VSeed).build() as PivotTableConstructorOptions

    expect((spec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([
      ['province', 130],
      ['city', 'auto'],
    ])
    expect((spec.columns as any[]).map((c) => [c.dimensionKey, c.width])).toEqual([['region', 150]])
    expect((spec.indicators as any[]).map((ind) => [ind.indicatorKey, ind.width])).toEqual([
      ['sales', 145],
      ['profit', 'auto'],
    ])
    expect(spec.defaultHeaderColWidth).toEqual(['auto', 'auto', 115])
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [{ dimensionKey: 'region', value: '华东' }],
        width: 210,
      },
    ])
  })

  it('applies byPath with measureId when indicatorsAsCol=true and skips indicatorHeaderWidth', () => {
    const spec = Builder.from({
      chartType: 'pivotTable',
      dataset,
      dimensions: [
        { id: 'city', encoding: 'row' },
        { id: 'province', encoding: 'row' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'sales' }, { id: 'profit' }],
      indicatorsAsCol: true,
      columnWidths: {
        byField: { province: 130 },
        indicatorHeaderWidth: 115,
        byPath: [{ path: [{ dimensionId: 'region', value: '华东' }, { measureId: 'sales' }], width: 220 }],
      },
    } as VSeed).build() as PivotTableConstructorOptions

    expect((spec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([
      ['city', 'auto'],
      ['province', 130],
    ])
    expect(spec.defaultHeaderColWidth).toBe('auto')
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { indicatorKey: 'sales' },
        ],
        width: 220,
      },
    ])
  })

  it('is a no-op when columnWidths is absent or rows/indicators are unset', () => {
    const rawSpec = { indicatorsAsCol: false, hideIndicatorName: false } as Partial<PivotTableConstructorOptions>
    expect(
      pivotTableColumnWidths(rawSpec, {
        advancedVSeed: {},
      } as SpecPipelineContext),
    ).toBe(rawSpec)

    const withWidth = pivotTableColumnWidths(rawSpec, {
      advancedVSeed: { columnWidths: { indicatorHeaderWidth: 90 } },
    } as SpecPipelineContext) as PivotTableConstructorOptions
    expect(withWidth.defaultHeaderColWidth).toEqual([90])
  })
})

describe('pivotChart columnWidths', () => {
  it('applies byField on row dimensions and byPath on pivoted column chart (indicatorsAsCol=false)', () => {
    const spec = Builder.from({
      chartType: 'column',
      dataset: [
        { delivery_method: '一级', customer_type: '公司', region: '华东', sales: 100 },
        { delivery_method: '二级', customer_type: '消费者', region: '华北', sales: 200 },
      ],
      dimensions: [
        { id: 'delivery_method', encoding: 'xAxis' },
        { id: 'customer_type', encoding: 'row' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'sales', encoding: 'yAxis' }],
      columnWidths: {
        byField: { customer_type: 110, removed_dim: 80 },
        byPath: [
          { path: [{ dimensionId: 'region', value: '华东' }], width: 320 },
          { path: [{ dimensionId: 'region', value: '华北' }, { measureId: 'sales' }], width: 280 },
        ],
      },
    } as VSeed).build() as PivotChartConstructorOptions

    expect((spec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([['customer_type', 110]])
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [{ dimensionKey: 'region', value: '华东' }],
        width: 320,
      },
    ])
  })

  it('resolves byPath with and without measureId on indicatorsAsCol=true pivot charts (bar)', () => {
    const spec = Builder.from({
      chartType: 'bar',
      dataset: [
        { category: 'A', region: '华东', sales: 100, profit: 30 },
        { category: 'B', region: '华北', sales: 200, profit: 60 },
      ],
      dimensions: [
        { id: 'category', encoding: 'yAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [
        { id: 'sales', encoding: 'xAxis' },
        { id: 'profit', encoding: 'xAxis' },
      ],
      columnWidths: {
        byPath: [
          { path: [{ dimensionId: 'region', value: '华东' }], width: 310 },
          { path: [{ dimensionId: 'region', value: '华北' }, { measureId: 'profit' }], width: 260 },
        ],
      },
    } as VSeed).build() as PivotChartConstructorOptions

    expect(spec.indicatorsAsCol).toBe(true)
    const firstIndicatorKey = (spec.indicators as any[])[0].indicatorKey
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { indicatorKey: firstIndicatorKey },
        ],
        width: 310,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { indicatorKey: firstIndicatorKey },
        ],
        width: 260,
      },
    ])
  })

  it('applies indicatorHeaderWidth on FoldYMeasureId row in pivoted scatter and on non-axis multi-measure pie', () => {
    const scatterSpec = Builder.from({
      chartType: 'scatter',
      dataset: [
        { x: 1, y1: 10, y2: 20, group: 'G1' },
        { x: 2, y1: 15, y2: 25, group: 'G2' },
      ],
      dimensions: [{ id: 'group', encoding: 'color' }],
      measures: [
        { id: 'x', encoding: 'xAxis' },
        { id: 'y1', encoding: 'yAxis' },
        { id: 'y2', encoding: 'yAxis' },
      ],
      columnWidths: {
        indicatorHeaderWidth: 92,
      },
    } as VSeed).build() as PivotChartConstructorOptions

    const foldYRow = (scatterSpec.rows as any[]).find((r) => r.dimensionKey === FoldYMeasureId)
    expect(foldYRow?.width).toBe(92)
    expect(scatterSpec.defaultHeaderColWidth).toBe('auto')

    const pieSpec = Builder.from({
      chartType: 'pie',
      dataset: [
        { category: 'A', region: '华东', sales: 100, profit: 30 },
        { category: 'B', region: '华北', sales: 200, profit: 50 },
      ],
      dimensions: [
        { id: 'category', encoding: 'color' },
        { id: 'region', encoding: 'row' },
      ],
      measures: [
        { id: 'sales', encoding: 'angle', parentId: 'salesGroup' },
        { id: 'profit', encoding: 'angle', parentId: 'profitGroup' },
      ],
      columnWidths: {
        byField: { region: 105 },
        indicatorHeaderWidth: 88,
      },
    } as VSeed).build() as PivotChartConstructorOptions

    expect((pieSpec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([['region', 105]])
    expect(pieSpec.hideIndicatorName).toBe(false)
    expect(pieSpec.defaultHeaderColWidth).toEqual(['auto', 88])
  })

  it('handles direct pivotColumnWidths edge cases cleanly', () => {
    const baseSpec = {
      rows: ['rowA'],
      indicators: ['indA'],
      indicatorsAsCol: true,
      hideIndicatorName: false,
    } as unknown as Partial<PivotChartConstructorOptions>

    expect(pivotColumnWidths(baseSpec, { advancedVSeed: {} } as SpecPipelineContext)).toBe(baseSpec)

    const result = pivotColumnWidths(baseSpec, {
      advancedVSeed: {
        columnWidths: {
          indicatorHeaderWidth: 100,
          byPath: [{ path: [{ measureId: 'indA' }], width: 250 }],
        },
      },
    } as SpecPipelineContext) as PivotChartConstructorOptions

    expect(result.defaultHeaderColWidth).toBeUndefined()
    expect(result.columnWidthConfig).toEqual([{ dimensions: [{ indicatorKey: 'indA' }], width: 250 }])

    const emptySpec = {
      indicatorsAsCol: false,
      hideIndicatorName: false,
    } as Partial<PivotChartConstructorOptions>
    const nonAxisEmpty = pivotColumnWidths(emptySpec, {
      advancedVSeed: {
        columnWidths: {
          indicatorHeaderWidth: 76,
          byPath: [{ path: [], width: 300 }],
        },
      },
    } as SpecPipelineContext) as PivotChartConstructorOptions
    expect(nonAxisEmpty.defaultHeaderColWidth).toEqual([76])
    expect(nonAxisEmpty.columnWidthConfig).toEqual([{ dimensions: [], width: 300 }])
  })
})
