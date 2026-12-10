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

      // line -> scatter ensures both xAxis and yAxis are satisfied
      chart.chartType.changeChartType('scatter')
      expect(chart.measures.findAll().map((m) => m.getEncoding())).toEqual(['xAxis', 'yAxis', 'tooltip'])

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
      expect(chart.dimensions.findAll()[0].getEncoding()).toBe('xAxis')
      expect(chart.measures.findAll()[0].getEncoding()).toBe('yAxis')
    } finally {
      chart.doc.destroy()
    }
  })
})
