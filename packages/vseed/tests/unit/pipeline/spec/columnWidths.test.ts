import { beforeAll, describe, expect, it } from '@rstest/core'
import {
  Builder,
  registerAll,
  zColumnWidth,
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
import { FoldXMeasureId, FoldYMeasureId } from 'src/dataReshape/constant'
import {
  applyListTableColumnWidths,
  applyPivotColumnWidths,
  buildIndicatorHeaderColWidth,
  buildPivotColumnWidthConfig,
  extractColumnDimensionTuples,
} from 'src/pipeline/utils'
import { tableColumnWidths } from 'src/pipeline/spec/table/pipes/columns/tableColumnWidths'
import { pivotTableColumnWidths } from 'src/pipeline/spec/table/pipes/columns/pivotTableColumnWidths'
import { pivotColumnWidths } from 'src/pipeline/spec/chart/pipes/pivotChart/pivotColumnWidths'
import type { SpecPipelineContext } from 'src/types'

beforeAll(() => {
  registerAll()
})

describe('columnWidths schema and helpers', () => {
  it('validates valid rule forms and strictly rejects invalid shapes, empty keys, or non-positive widths', () => {
    const valid: ColumnWidths = [
      { field: 'customer_type', width: 96 },
      { field: 'sales', width: 140 },
      { role: 'indicatorHeader', width: 110 },
      { field: 'sales', columns: { region: '华东', year: 2025 }, width: 200 },
      { columns: { region: '华北' }, width: 160 },
      { columns: {}, width: 320 },
    ]

    expect(zColumnWidths.parse(valid)).toEqual(valid)
    expect(zColumnWidth.parse(valid[0])).toEqual(valid[0])
    expect(zTable.parse({ chartType: 'table', columnWidths: valid }).columnWidths).toEqual(valid)
    expect(zPivotTable.parse({ chartType: 'pivotTable', columnWidths: valid }).columnWidths).toEqual(valid)
    expect(zColumn.parse({ chartType: 'column', columnWidths: valid }).columnWidths).toEqual(valid)

    expect(() => zColumnWidth.parse({ field: 'customer_type', width: 0 })).toThrow()
    expect(() => zColumnWidth.parse({ field: '', width: 100 })).toThrow()
    expect(() => zColumnWidth.parse({ role: 'indicatorHeader', width: -20 })).toThrow()
    expect(() => zColumnWidth.parse({ role: 'indicatorHeader', field: 'sales', width: 100 })).toThrow()
    expect(() => zColumnWidth.parse({ role: 'indicatorHeader', columns: { region: '华东' }, width: 100 })).toThrow()
    expect(() => zColumnWidth.parse({ columns: { '': 'A' }, width: 100 })).toThrow()
    expect(() => zColumnWidth.parse({ width: 100 })).toThrow()
  })

  it('handles helper edge cases and CSS-like specificity + later-wins precedence', () => {
    expect(buildIndicatorHeaderColWidth(2, undefined)).toBeUndefined()
    expect(buildIndicatorHeaderColWidth(2, 120)).toEqual(['auto', 'auto', 120])

    expect(buildPivotColumnWidthConfig(undefined, { indicatorsAsCol: true, indicatorKeys: ['a'] })).toBeUndefined()
    expect(buildPivotColumnWidthConfig([], { indicatorsAsCol: true, indicatorKeys: ['a'] })).toBeUndefined()
    expect(
      buildPivotColumnWidthConfig([{ field: 'sales', width: 120 }], {
        indicatorsAsCol: true,
        indicatorKeys: ['sales'],
      }),
    ).toBeUndefined()
    expect(
      buildPivotColumnWidthConfig([{ field: 'sales', columns: { region: '华东' }, width: 180 }], {
        indicatorsAsCol: false,
        indicatorKeys: ['sales'],
      }),
    ).toBeUndefined()
    expect(
      buildPivotColumnWidthConfig([{ field: 'missing', columns: { region: '华东' }, width: 200 }], {
        indicatorsAsCol: true,
        indicatorKeys: ['sales'],
      }),
    ).toBeUndefined()
    expect(
      buildPivotColumnWidthConfig([{ columns: { region: '华东' }, width: 200 }], {
        indicatorsAsCol: false,
        indicatorKeys: [],
        hasFoldXMeasureCol: true,
        foldXMeasureIds: [],
      }),
    ).toEqual([{ dimensions: [{ dimensionKey: 'region', value: '华东' }], width: 200 }])

    // Specificity: { field, columns } > { columns }; more column keys > fewer; later rule wins on tie; deduplicated.
    expect(
      buildPivotColumnWidthConfig(
        [
          { columns: { region: '华东' }, width: 160 },
          { columns: { region: '华东' }, width: 180 },
          { field: 'sales', columns: { region: '华东' }, width: 200 },
          { field: 'sales', columns: { region: '华东' }, width: 240 },
        ],
        { indicatorsAsCol: true, indicatorKeys: ['sales', 'profit'] },
      ),
    ).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { indicatorKey: 'sales' },
        ],
        width: 240,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { indicatorKey: 'profit' },
        ],
        width: 180,
      },
    ])

    // Multi-level column tuples: partial rules expand to full paths and more specific rules override broader ones regardless of order.
    const multiLevelTuples = extractColumnDimensionTuples(
      [
        { region: '华东', year: 2024 },
        { region: '华东', year: 2025 },
        { region: '华北', year: 2024 },
      ],
      ['region', 'year'],
    )
    expect(
      buildPivotColumnWidthConfig(
        [
          { columns: { region: '华东' }, width: 160 },
          { columns: { year: 2024, region: '华东' }, width: 190 },
          { field: 'sales', columns: { region: '华东' }, width: 210 },
          { field: 'sales', columns: { region: '华东', year: 2024 }, width: 240 },
          { columns: { removed: 'X' }, width: 999 },
        ],
        {
          indicatorsAsCol: true,
          indicatorKeys: ['sales', 'profit'],
          columnTuples: multiLevelTuples,
        },
      ),
    ).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
          { indicatorKey: 'sales' },
        ],
        width: 240,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
          { indicatorKey: 'sales' },
        ],
        width: 210,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
          { indicatorKey: 'profit' },
        ],
        width: 190,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
          { indicatorKey: 'profit' },
        ],
        width: 160,
      },
    ])

    // Fallback when columnTuples is omitted for FoldXMeasureId group rules.
    expect(
      buildPivotColumnWidthConfig([{ columns: { region: '华北' }, width: 260 }], {
        indicatorsAsCol: false,
        indicatorKeys: [],
        hasFoldXMeasureCol: true,
        foldXMeasureIds: ['x1', 'x2'],
      }),
    ).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { dimensionKey: FoldXMeasureId, value: 'x1' },
        ],
        width: 260,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { dimensionKey: FoldXMeasureId, value: 'x2' },
        ],
        width: 260,
      },
    ])

    // extractColumnDimensionTuples handles empty/malformed inputs and object-map records.
    expect(extractColumnDimensionTuples([{ region: '华东' }], [])).toEqual([])
    expect(extractColumnDimensionTuples(null, ['region'])).toEqual([])
    expect(extractColumnDimensionTuples([null, { other: 1 }], ['region'])).toEqual([])
    expect(extractColumnDimensionTuples({ ind1: [{ region: '华东' }, null], ind2: 'invalid' }, ['region'])).toEqual([
      [{ dimensionKey: 'region', value: '华东' }],
    ])
    expect(
      extractColumnDimensionTuples(
        [
          { region: '华东', year: 2024 },
          { region: '华东' },
        ],
        ['region', 'year'],
      ),
    ).toEqual([
      [
        { dimensionKey: 'region', value: '华东' },
        { dimensionKey: 'year', value: 2024 },
      ],
    ])
  })
})

describe('table columnWidths', () => {
  it('applies field rules over legacy width, respects later-wins, and stays stable across reorder, add, delete, and nested groups', () => {
    const columnWidths: ColumnWidths = [
      { field: 'province', width: 100 },
      { field: 'province', width: 140 },
      { field: 'sales', width: 180 },
      { field: 'deleted_field', width: 999 },
    ]

    const spec = Builder.from({
      chartType: 'table',
      dataset: [{ province: '浙江', city: '杭州', sales: 120, profit: 30 }],
      dimensions: [
        {
          id: 'geo',
          alias: '地域',
          children: [
            { id: 'city', width: 90 },
            { id: 'province', width: 80 },
          ],
        },
      ],
      measures: [
        { id: 'profit', width: 100 },
        { id: 'sales', width: 110 },
      ],
      columnWidths,
    } as VSeed).build() as ListTableConstructorOptions

    const geoGroup = (spec.columns ?? [])[0] as any
    expect(geoGroup.columns.map((col: any) => [col.field, col.width])).toEqual([
      ['city', 90],
      ['province', 140],
    ])
    expect((spec.columns ?? []).slice(1).map((col: any) => [col.field, col.width])).toEqual([
      ['profit', 100],
      ['sales', 180],
    ])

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

  it('handles applyListTableColumnWidths and tableColumnWidths no-op branches', () => {
    const raw = { columns: [{ field: 123 as any, title: 'num' }] } as Partial<ListTableConstructorOptions>
    expect(applyListTableColumnWidths(raw, undefined)).toBe(raw)
    expect(applyListTableColumnWidths(raw, [{ role: 'indicatorHeader', width: 100 }])).toBe(raw)
    expect(applyListTableColumnWidths({}, [{ field: 'a', width: 100 }])).toEqual({})
    expect(
      tableColumnWidths(raw, {
        advancedVSeed: { columnWidths: [{ field: 'a', width: 100 }] },
      } as SpecPipelineContext),
    ).toEqual(raw)
  })

  it('does not leak Object.prototype properties for field IDs like toString or __proto__', () => {
    const raw = {
      columns: [
        { field: 'toString', title: 'toString', width: 90 },
        { field: '__proto__', title: '__proto__', width: 85 },
        { field: 'sales', title: 'sales', width: 100 },
      ],
    } as Partial<ListTableConstructorOptions>

    const withSalesOnly = applyListTableColumnWidths(raw, [{ field: 'sales', width: 180 }])
    expect((withSalesOnly.columns as any[]).map((col) => [col.field, col.width])).toEqual([
      ['toString', 90],
      ['__proto__', 85],
      ['sales', 180],
    ])

    const withProtoFields = applyListTableColumnWidths(raw, [
      { field: 'toString', width: 130 },
      { field: '__proto__', width: 150 },
    ])
    expect((withProtoFields.columns as any[]).map((col) => [col.field, col.width])).toEqual([
      ['toString', 130],
      ['__proto__', 150],
      ['sales', 100],
    ])
  })
})

describe('pivotTable columnWidths', () => {
  const dataset = [
    { province: '浙江', city: '杭州', region: '华东', sales: 120, profit: 30 },
    { province: '北京', city: '北京', region: '华北', sales: 200, profit: 50 },
  ]

  it('applies field rules, indicatorHeader role (indicatorsAsCol=false), and column rules', () => {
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
      columnWidths: [
        { field: 'province', width: 130 },
        { field: 'region', width: 150 },
        { field: 'sales', width: 145 },
        { role: 'indicatorHeader', width: 115 },
        { columns: { region: '华东' }, width: 210 },
        { field: 'sales', columns: { region: '华东' }, width: 260 },
      ],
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

  it('expands group rules and prioritizes { field, columns } over { columns } when indicatorsAsCol=true', () => {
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
      columnWidths: [
        { field: 'province', width: 130 },
        { role: 'indicatorHeader', width: 115 },
        { columns: { region: '华北' }, width: 175 },
        { field: 'sales', columns: { region: '华东' }, width: 220 },
      ],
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
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { indicatorKey: 'sales' },
        ],
        width: 175,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { indicatorKey: 'profit' },
        ],
        width: 175,
      },
    ])
  })

  it('handles string row/column/indicator entries and no-op branches cleanly', () => {
    const rawSpec = { indicatorsAsCol: false, hideIndicatorName: false } as Partial<PivotTableConstructorOptions>
    expect(pivotTableColumnWidths(rawSpec, { advancedVSeed: {} } as SpecPipelineContext)).toBe(rawSpec)

    const withWidth = pivotTableColumnWidths(rawSpec, {
      advancedVSeed: { columnWidths: [{ role: 'indicatorHeader', width: 90 }] },
    } as SpecPipelineContext) as PivotTableConstructorOptions
    expect(withWidth.defaultHeaderColWidth).toEqual([90])

    const stringEntries = applyPivotColumnWidths(
      {
        rows: ['r1', 'r2'],
        columns: ['c1', 'c2'],
        indicators: ['m1', 'm2'],
        indicatorsAsCol: true,
      } as unknown as Partial<PivotTableConstructorOptions>,
      [
        { field: 'r1', width: 100 },
        { field: 'c1', width: 120 },
        { field: 'm1', width: 140 },
      ],
      { applyToColumns: true, applyToIndicators: true },
    )
    expect(stringEntries.rows).toEqual([{ dimensionKey: 'r1', title: 'r1', width: 100 }, 'r2'])
    expect(stringEntries.columns).toEqual([{ dimensionKey: 'c1', title: 'c1', width: 120 }, 'c2'])
    expect(stringEntries.indicators).toEqual([{ indicatorKey: 'm1', title: 'm1', width: 140 }, 'm2'])

    const protoSafe = applyPivotColumnWidths(
      {
        rows: [{ dimensionKey: 'toString', title: 'toString', width: 80 }],
        columns: [{ dimensionKey: '__proto__', title: '__proto__', width: 90 }],
        indicators: [{ indicatorKey: 'constructor', title: 'constructor', width: 100 }],
        indicatorsAsCol: true,
      } as unknown as Partial<PivotTableConstructorOptions>,
      [{ field: 'other', width: 200 }],
      { applyToColumns: true, applyToIndicators: true },
    )
    expect((protoSafe.rows as any[])[0].width).toBe(80)
    expect((protoSafe.columns as any[])[0].width).toBe(90)
    expect((protoSafe.indicators as any[])[0].width).toBe(100)
  })

  it('expands partial multi-level column rules to full leaf paths for PivotTable', () => {
    const multiColDataset = [
      { province: '浙江', region: '华东', year: 2024, sales: 120, profit: 30 },
      { province: '浙江', region: '华东', year: 2025, sales: 160, profit: 45 },
      { province: '北京', region: '华北', year: 2024, sales: 200, profit: 55 },
    ]
    const spec = Builder.from({
      chartType: 'pivotTable',
      dataset: multiColDataset,
      dimensions: [
        { id: 'province', encoding: 'row' },
        { id: 'region', encoding: 'column' },
        { id: 'year', encoding: 'column' },
      ],
      measures: [{ id: 'sales' }, { id: 'profit' }],
      indicatorsAsCol: true,
      columnWidths: [
        { columns: { region: '华东' }, width: 170 },
        { field: 'sales', columns: { region: '华东' }, width: 210 },
        { field: 'sales', columns: { region: '华东', year: 2024 }, width: 240 },
      ],
    } as VSeed).build() as PivotTableConstructorOptions

    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
          { indicatorKey: 'sales' },
        ],
        width: 240,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
          { indicatorKey: 'sales' },
        ],
        width: 210,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
          { indicatorKey: 'profit' },
        ],
        width: 170,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
          { indicatorKey: 'profit' },
        ],
        width: 170,
      },
    ])

    const indicatorsAsRowSpec = Builder.from({
      chartType: 'pivotTable',
      dataset: multiColDataset,
      dimensions: [
        { id: 'province', encoding: 'row' },
        { id: 'region', encoding: 'column' },
        { id: 'year', encoding: 'column' },
      ],
      measures: [{ id: 'sales' }, { id: 'profit' }],
      indicatorsAsCol: false,
      columnWidths: [
        { columns: { region: '华东' }, width: 180 },
        { columns: { region: '华东', year: 2025 }, width: 220 },
      ],
    } as VSeed).build() as PivotTableConstructorOptions

    expect(indicatorsAsRowSpec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
        ],
        width: 220,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
        ],
        width: 180,
      },
    ])
  })
})

describe('pivotChart columnWidths', () => {
  it('applies field rules on row dimensions and column rules on pivoted column chart (indicatorsAsCol=false)', () => {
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
      columnWidths: [
        { field: 'customer_type', width: 110 },
        { field: 'removed_dim', width: 80 },
        { columns: { region: '华东' }, width: 320 },
        { field: 'sales', columns: { region: '华北' }, width: 280 },
      ],
    } as VSeed).build() as PivotChartConstructorOptions

    expect((spec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([['customer_type', 110]])
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [{ dimensionKey: 'region', value: '华东' }],
        width: 320,
      },
    ])

    const multiColFacetSpec = Builder.from({
      chartType: 'column',
      dataset: [
        { delivery_method: '一级', customer_type: '公司', region: '华东', year: 2024, sales: 100 },
        { delivery_method: '一级', customer_type: '公司', region: '华东', year: 2025, sales: 150 },
        { delivery_method: '二级', customer_type: '消费者', region: '华北', year: 2024, sales: 200 },
      ],
      dimensions: [
        { id: 'delivery_method', encoding: 'xAxis' },
        { id: 'customer_type', encoding: 'row' },
        { id: 'region', encoding: 'column' },
        { id: 'year', encoding: 'column' },
      ],
      measures: [{ id: 'sales', encoding: 'yAxis' }],
      columnWidths: [
        { columns: { region: '华东' }, width: 320 },
        { columns: { region: '华东', year: 2024 }, width: 260 },
      ],
    } as VSeed).build() as PivotChartConstructorOptions

    expect(multiColFacetSpec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2024 },
        ],
        width: 260,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: 'year', value: 2025 },
        ],
        width: 320,
      },
    ])
  })

  it('resolves { field, columns } and { columns } on indicatorsAsCol=true pivot charts (bar)', () => {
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
      columnWidths: [
        { columns: { region: '华东' }, width: 310 },
        { field: 'profit', columns: { region: '华北' }, width: 260 },
      ],
    } as VSeed).build() as PivotChartConstructorOptions

    expect(spec.indicatorsAsCol).toBe(true)
    const firstIndicatorKey = (spec.indicators as any[])[0].indicatorKey
    expect(spec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { indicatorKey: firstIndicatorKey },
        ],
        width: 260,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { indicatorKey: firstIndicatorKey },
        ],
        width: 310,
      },
    ])
  })

  it('maps FoldXMeasureId column rules and FoldYMeasureId indicatorHeader role on multi-measure scatter', () => {
    const scatterSpec = Builder.from({
      chartType: 'scatter',
      dataset: [
        { x1: 1, x2: 2, y1: 10, y2: 20, region: '华东', group: 'G1' },
        { x1: 3, x2: 4, y1: 15, y2: 25, region: '华北', group: 'G2' },
      ],
      dimensions: [
        { id: 'group', encoding: 'color' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [
        { id: 'x1', encoding: 'xAxis' },
        { id: 'x2', encoding: 'xAxis' },
        { id: 'y1', encoding: 'yAxis' },
        { id: 'y2', encoding: 'yAxis' },
      ],
      columnWidths: [
        { role: 'indicatorHeader', width: 92 },
        { field: 'x1', columns: { region: '华东' }, width: 300 },
        { field: 'y1', columns: { region: '华东' }, width: 999 },
        { columns: { region: '华北' }, width: 260 },
      ],
    } as VSeed).build() as PivotChartConstructorOptions

    const foldYRow = (scatterSpec.rows as any[]).find((r) => r.dimensionKey === FoldYMeasureId)
    expect(foldYRow?.width).toBe(92)
    expect(scatterSpec.defaultHeaderColWidth).toBe('auto')
    expect(scatterSpec.columnWidthConfig).toEqual([
      {
        dimensions: [
          { dimensionKey: 'region', value: '华东' },
          { dimensionKey: FoldXMeasureId, value: 'x1' },
        ],
        width: 300,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { dimensionKey: FoldXMeasureId, value: 'x1' },
        ],
        width: 260,
      },
      {
        dimensions: [
          { dimensionKey: 'region', value: '华北' },
          { dimensionKey: FoldXMeasureId, value: 'x2' },
        ],
        width: 260,
      },
    ])
  })

  it('applies indicatorHeader role on non-axis multi-measure pie and handles direct pipe edge cases', () => {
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
      columnWidths: [
        { field: 'region', width: 105 },
        { role: 'indicatorHeader', width: 88 },
      ],
    } as VSeed).build() as PivotChartConstructorOptions

    expect((pieSpec.rows as any[]).map((r) => [r.dimensionKey, r.width])).toEqual([['region', 105]])
    expect(pieSpec.hideIndicatorName).toBe(false)
    expect(pieSpec.defaultHeaderColWidth).toEqual(['auto', 88])

    const baseSpec = {
      rows: ['rowA'],
      indicators: ['indA'],
      indicatorsAsCol: true,
      hideIndicatorName: false,
    } as unknown as Partial<PivotChartConstructorOptions>

    expect(pivotColumnWidths(baseSpec, { advancedVSeed: {} } as SpecPipelineContext)).toBe(baseSpec)

    const result = pivotColumnWidths(baseSpec, {
      advancedVSeed: {
        columnWidths: [
          { role: 'indicatorHeader', width: 100 },
          { field: 'indA', columns: {}, width: 250 },
        ],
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
        columnWidths: [
          { role: 'indicatorHeader', width: 76 },
          { columns: {}, width: 300 },
        ],
      },
    } as SpecPipelineContext) as PivotChartConstructorOptions
    expect(nonAxisEmpty.defaultHeaderColWidth).toEqual([76])
    expect(nonAxisEmpty.columnWidthConfig).toEqual([{ dimensions: [], width: 300 }])
  })
})
