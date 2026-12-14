import { createVBI, transitionDimensionEncodings, transitionMeasureEncodings } from '@visactor/vbi'
import { reapplyDimensionEncodings } from 'src/chart-builder/features/chart-type/reapply-dimension-encodings'
import { reapplyMeasureEncodings } from 'src/chart-builder/features/chart-type/reapply-measure-encodings'

describe('smart chart type encoding transition', () => {
  it('preserves compatible channels and swaps xAxis/yAxis between column and bar charts', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.chartType.changeChartType('column')
      chart.dimensions.add('date', (d) => d.setEncoding('xAxis'))
      chart.dimensions.add('region', (d) => d.setEncoding('color'))
      chart.dimensions.add('segment', (d) => d.setEncoding('column'))
      chart.measures.add('sales', (m) => m.setEncoding('yAxis'))
      chart.measures.add('profit', (m) => m.setEncoding('tooltip'))
      chart.measures.add('discount', (m) => m.setEncoding('label'))

      // column -> line keeps every compatible encoding including facet column, tooltip, label
      chart.chartType.changeChartType('line')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color', 'column'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'tooltip', 'label'])

      // line -> bar swaps xAxis <-> yAxis while keeping color, facet column, tooltip, label
      chart.chartType.changeChartType('bar')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['yAxis', 'color', 'column'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['xAxis', 'tooltip', 'label'])

      // bar -> column swaps axes back
      chart.chartType.changeChartType('column')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color', 'column'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'tooltip', 'label'])
    } finally {
      chart.doc.destroy()
    }
  })

  it('prevents table/pivotTable homonym channels from leaking into chart facet/detail channels', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.dimensions.add('region', () => {})
      chart.dimensions.add('category', () => {})
      chart.measures.add('sales', () => {})
      chart.measures.add('profit', () => {})
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['column', 'column'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['column', 'column'])

      // table.column must become xAxis/color & yAxis, NOT facet column
      chart.chartType.changeChartType('column')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'yAxis'])

      // pivotTable row/column/detail must not leak when switching to line
      chart.chartType.changeChartType('pivotTable', { resetEncodings: true })
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['column', 'row'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['detail', 'detail'])
      chart.chartType.changeChartType('line')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'yAxis'])
    } finally {
      chart.doc.destroy()
    }
  })

  it('maps dualAxis and required channels cleanly when switching across chart families', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.chartType.changeChartType('column')
      chart.dimensions.add('region', (d) => d.setEncoding('xAxis'))
      chart.dimensions.add('category', (d) => d.setEncoding('color'))
      chart.measures.add('sales', (m) => m.setEncoding('yAxis'))
      chart.measures.add('profit', (m) => m.setEncoding('yAxis'))
      chart.measures.add('count', (m) => m.setEncoding('tooltip'))

      // column -> dualAxis maps yAxis measures to primary/secondary and keeps tooltip
      chart.chartType.changeChartType('dualAxis')
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual([
        'primaryYAxis',
        'secondaryYAxis',
        'tooltip',
      ])

      // dualAxis -> bar maps primary/secondary to xAxis and keeps tooltip
      chart.chartType.changeChartType('bar')
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['xAxis', 'xAxis', 'tooltip'])

      // bar -> dualAxis -> line maps primary/secondary to yAxis
      chart.chartType.changeChartType('dualAxis')
      chart.chartType.changeChartType('line')
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'yAxis', 'tooltip'])

      // line -> scatter keeps m1 on yAxis and promotes duplicate yAxis (m2) to xAxis while keeping tooltip
      chart.chartType.changeChartType('scatter')
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'xAxis', 'tooltip'])

      // heatmap ensures both xAxis and yAxis dimensions and color measure
      chart.chartType.changeChartType('heatmap')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'yAxis'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toContain('color')
    } finally {
      chart.doc.destroy()
    }
  })

  it('restores displaced encodings on round-trip via in-memory memory without polluting persisted DSL', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.chartType.changeChartType('column')
      chart.dimensions.add('date', (d) => d.setEncoding('xAxis'))
      chart.dimensions.add('region', (d) => d.setEncoding('row'))
      chart.measures.add('sales', (m) => m.setEncoding('yAxis'))
      chart.measures.add('profit', (m) => m.setEncoding('tooltip'))

      // Round-trip through table -> pie -> column restores displaced encodings
      chart.chartType.changeChartType('table')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['column', 'column'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['column', 'column'])
      expect(chart.build()).not.toHaveProperty('encodingPreferences')

      chart.chartType.changeChartType('pie')
      chart.chartType.changeChartType('column')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'row'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'tooltip'])

      // Manual edit after switching invalidates stale preference
      chart.chartType.changeChartType('table')
      const profitId = chart.measures.findAll()[1].getId()
      chart.measures.update(profitId, (m) => m.setEncoding('label'))
      chart.chartType.changeChartType('column')
      expect(chart.measures.findAll()[1].getEncoding()).toBe('label')
    } finally {
      chart.doc.destroy()
    }
  })

  it('supports stateless transition helpers and fallback reapply defaults', () => {
    expect(transitionDimensionEncodings('column', 'column', [])).toEqual([])
    expect(transitionMeasureEncodings('column', 'column', [])).toEqual([])
    expect(transitionDimensionEncodings('heatmap', 'sankey', [{ id: 'd1', encoding: 'xAxis' }])).toEqual(['source'])
    expect(transitionMeasureEncodings('column', 'scatter', [{ id: 'm1', encoding: 'tooltip' }])).toEqual(['xAxis'])
    expect(transitionDimensionEncodings('table', 'table', [{ id: 'd1', encoding: 'column' }])).toEqual(['column'])
    expect(
      transitionMeasureEncodings('dualAxis', 'bar', [
        { id: 'm1', encoding: 'primaryYAxis' },
        { id: 'm2', encoding: 'secondaryYAxis' },
      ]),
    ).toEqual(['xAxis', 'xAxis'])
    expect(transitionDimensionEncodings('column', 'line', [{ id: 'd1' }])).toEqual(['xAxis'])
    expect(transitionMeasureEncodings('column', 'line', [{ id: 'm1' }])).toEqual(['yAxis'])

    // Verify reapply helpers work with omitted optional parameters and missing node id
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.dimensions.add('region', () => {})
      chart.measures.add('sales', () => {})
      chart.dsl.get('dimensions').get(0).delete('id')
      chart.dsl.get('measures').get(0).delete('id')
      reapplyDimensionEncodings(chart.dsl, 'column')
      reapplyMeasureEncodings(chart.dsl, 'column')
      reapplyDimensionEncodings(chart.dsl, 'column', 'table', new Map())
      reapplyMeasureEncodings(chart.dsl, 'column', 'table', new Map())
      expect(chart.dimensions.findAll()[0].getEncoding()).toBe('xAxis')
      expect(chart.measures.findAll()[0].getEncoding()).toBe('yAxis')
    } finally {
      chart.doc.destroy()
    }
  })

  it('uses two-pass required channel promotion and axis-measure ordinal mapping for dualAxis', () => {
    // column -> raceBar preserves axis swap on idx 0 and promotes idx 1 to player
    expect(
      transitionDimensionEncodings('column', 'raceBar', [
        { id: 'd1', encoding: 'xAxis' },
        { id: 'd2', encoding: 'color' },
        { id: 'd3', encoding: 'tooltip' },
      ]),
    ).toEqual(['yAxis', 'player', 'tooltip'])

    // column -> scatter promotes duplicate yAxis instead of clobbering unrelated tooltip
    expect(
      transitionMeasureEncodings('column', 'scatter', [
        { id: 'm1', encoding: 'tooltip' },
        { id: 'm2', encoding: 'yAxis' },
        { id: 'm3', encoding: 'yAxis' },
      ]),
    ).toEqual(['tooltip', 'yAxis', 'xAxis'])

    // column -> dualAxis maps axis measures by ordinal without clobbering leading tooltip
    expect(
      transitionMeasureEncodings('column', 'dualAxis', [
        { id: 'm1', encoding: 'tooltip' },
        { id: 'm2', encoding: 'yAxis' },
        { id: 'm3', encoding: 'yAxis' },
      ]),
    ).toEqual(['tooltip', 'primaryYAxis', 'secondaryYAxis'])
  })

  it('preserves preferences across homonym tabular hops, axis swaps, and does not leak reversible swaps', () => {
    const vbi = createVBI()
    // 1. treeMap -> table -> pivotTable -> treeMap keeps facet row (homonym in pivotTable must not clear pref)
    const tree = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      tree.chartType.changeChartType('treeMap')
      tree.dimensions.add('cat', (d) => d.setEncoding('hierarchy'))
      tree.dimensions.add('region', (d) => d.setEncoding('row'))
      tree.measures.add('sales', (m) => m.setEncoding('size'))
      tree.measures.add('profit', (m) => m.setEncoding('detail'))

      tree.chartType.changeChartType('table')
      tree.chartType.changeChartType('pivotTable')
      expect(tree.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['column', 'row'])
      expect(tree.measures.findAll().map((m) => m.getEncoding())).toEqual(['detail', 'detail'])

      tree.chartType.changeChartType('treeMap')
      expect(tree.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['hierarchy', 'row'])
      expect(tree.measures.findAll().map((m) => m.getEncoding())).toEqual(['size', 'detail'])
    } finally {
      tree.doc.destroy()
    }

    // 2. pivotTable -> table -> pivotTable round-trips ['row', 'column'] cleanly
    const pivot = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      pivot.chartType.changeChartType('pivotTable')
      pivot.dimensions.add('region', (d) => d.setEncoding('row'))
      pivot.dimensions.add('cat', (d) => d.setEncoding('column'))
      pivot.chartType.changeChartType('table')
      expect(pivot.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['column', 'column'])
      pivot.chartType.changeChartType('pivotTable')
      expect(pivot.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['row', 'column'])
    } finally {
      pivot.doc.destroy()
    }

    // 3. column -> table -> bar restores non-axis preferences and swaps axis preferences cleanly
    const colToBar = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      colToBar.chartType.changeChartType('column')
      colToBar.dimensions.add('date', (d) => d.setEncoding('xAxis'))
      colToBar.dimensions.add('region', (d) => d.setEncoding('row'))
      colToBar.measures.add('sales', (m) => m.setEncoding('yAxis'))
      colToBar.measures.add('profit', (m) => m.setEncoding('tooltip'))
      colToBar.measures.add('discount', (m) => m.setEncoding('label'))

      colToBar.chartType.changeChartType('table')
      colToBar.chartType.changeChartType('bar')
      expect(colToBar.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['yAxis', 'row'])
      expect(colToBar.measures.findAll().map((m) => m.getEncoding())).toEqual(['xAxis', 'tooltip', 'label'])

      // Reversible swap must not leak stale column yAxis into histogram
      colToBar.chartType.changeChartType('histogram')
      expect(colToBar.measures.findAll().map((m) => m.getEncoding())).toEqual(['value', 'tooltip', 'label'])
    } finally {
      colToBar.doc.destroy()
    }

    // 4. column -> bar -> pie -> bar preserves swapped bar encoding without flipping dimensions
    const colBarPie = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      colBarPie.chartType.changeChartType('column')
      colBarPie.dimensions.add('region', (d) => d.setEncoding('color'))
      colBarPie.dimensions.add('date', (d) => d.setEncoding('xAxis'))
      colBarPie.measures.add('sales', (m) => m.setEncoding('yAxis'))
      colBarPie.measures.add('profit', (m) => m.setEncoding('yAxis'))

      colBarPie.chartType.changeChartType('bar')
      expect(colBarPie.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['color', 'yAxis'])
      colBarPie.chartType.changeChartType('pie')
      colBarPie.chartType.changeChartType('bar')
      expect(colBarPie.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['color', 'yAxis'])
    } finally {
      colBarPie.doc.destroy()
    }

    // 5. column -> bar -> heatmap -> column preserves original color and xAxis bindings
    const heatRoundTrip = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      heatRoundTrip.chartType.changeChartType('column')
      heatRoundTrip.dimensions.add('region', (d) => d.setEncoding('color'))
      heatRoundTrip.dimensions.add('date', (d) => d.setEncoding('xAxis'))
      heatRoundTrip.dimensions.add('segment', (d) => d.setEncoding('detail'))
      heatRoundTrip.measures.add('sales', (m) => m.setEncoding('yAxis'))

      heatRoundTrip.chartType.changeChartType('bar')
      heatRoundTrip.chartType.changeChartType('heatmap')
      heatRoundTrip.chartType.changeChartType('column')
      expect(heatRoundTrip.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['color', 'xAxis', 'detail'])
    } finally {
      heatRoundTrip.doc.destroy()
    }
  })

  it('preserves pre-aggregated boxplot/pre-binned histogram encodings and avoids no-op undo entries', () => {
    const vbi = createVBI()
    const box = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      box.chartType.changeChartType('boxPlot')
      box.measures.add('min_v', (m) => m.setEncoding('min'))
      box.measures.add('q1_v', (m) => m.setEncoding('q1'))
      box.measures.add('med_v', (m) => m.setEncoding('median'))
      box.measures.add('q3_v', (m) => m.setEncoding('q3'))
      box.measures.add('max_v', (m) => m.setEncoding('max'))

      box.chartType.changeChartType('table')
      box.chartType.changeChartType('boxPlot')
      expect(box.measures.findAll().map((m) => m.getEncoding())).toEqual(['min', 'q1', 'median', 'q3', 'max'])

      // Same chartType without resetEncodings is a no-op (no bogus undo entry)
      box.undoManager.clear()
      box.chartType.changeChartType('boxPlot')
      expect(box.undoManager.canUndo()).toBe(false)
    } finally {
      box.doc.destroy()
    }

    const hist = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      hist.chartType.changeChartType('histogram')
      hist.measures.add('b0', (m) => m.setEncoding('x0'))
      hist.measures.add('b1', (m) => m.setEncoding('x1'))
      hist.measures.add('cnt', (m) => m.setEncoding('yAxis'))

      hist.chartType.changeChartType('table')
      hist.chartType.changeChartType('histogram')
      expect(hist.measures.findAll().map((m) => m.getEncoding())).toEqual(['x0', 'x1', 'yAxis'])
    } finally {
      hist.doc.destroy()
    }
  })

  it('transitions encodings cleanly for waterfall and gauge charts', () => {
    const vbi = createVBI()
    const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
    try {
      chart.chartType.changeChartType('waterfall')
      chart.dimensions.add('stage', (d) => d.setEncoding('xAxis'))
      chart.dimensions.add('region', (d) => d.setEncoding('color'))
      chart.measures.add('delta', (m) => m.setEncoding('yAxis'))
      chart.measures.add('note', (m) => m.setEncoding('tooltip'))

      // waterfall <-> bar swaps axes cleanly
      chart.chartType.changeChartType('bar')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['yAxis', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['xAxis', 'tooltip'])

      chart.chartType.changeChartType('waterfall')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'tooltip'])

      // waterfall -> gauge -> gaugeSegment preserves value and tooltip
      chart.chartType.changeChartType('gauge')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['color', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['value', 'tooltip'])

      chart.chartType.changeChartType('gaugeSegment')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['color', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['value', 'tooltip'])

      // gaugeSegment -> waterfall restores displaced xAxis/yAxis encodings
      chart.chartType.changeChartType('waterfall')
      expect(chart.dimensions.findAll().map((d) => d.getEncoding())).toEqual(['xAxis', 'color'])
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['yAxis', 'tooltip'])
    } finally {
      chart.doc.destroy()
    }
  })
})
