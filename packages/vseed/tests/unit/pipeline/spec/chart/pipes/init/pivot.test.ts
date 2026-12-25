import { beforeAll, describe, expect, it } from '@rstest/core'
import { Builder, registerAll, type VSeed } from '@visactor/vseed'
import type { PivotChartConstructorOptions } from '@visactor/vtable'
import { initPivot } from 'src/pipeline/spec/chart/pipes/init/pivot'
import type { SpecPipelineContext } from 'src/types'

beforeAll(() => {
  registerAll()
})

describe('initPivot', () => {
  it('enables autoWrapText by default on pivot chart spec', () => {
    const result = initPivot({}, {} as SpecPipelineContext) as PivotChartConstructorOptions

    expect(result.autoWrapText).toBe(true)
    expect(result.defaultHeaderColWidth).toBe('auto')
    expect(result.defaultHeaderRowHeight).toBe('auto')
  })

  it('produces autoWrapText: true for pivoted column charts', () => {
    const vseed: VSeed = {
      chartType: 'column',
      dataset: [
        { delivery_method: '一级', customer_type: '公司', sales: 644400 },
        { delivery_method: '二级', customer_type: '消费者', sales: 1831700 },
        { delivery_method: '一级', customer_type: '小型企业', sales: 920000 },
      ],
      dimensions: [
        { id: 'delivery_method', encoding: 'xAxis' },
        { id: 'customer_type', encoding: 'row' },
      ],
      measures: [{ id: 'sales', encoding: 'yAxis' }],
    }

    const spec = Builder.from(vseed).build() as PivotChartConstructorOptions
    expect(spec.autoWrapText).toBe(true)
    expect(spec.rows).toHaveLength(1)
  })

  it('produces autoWrapText: true for pivoted line charts with column dimensions', () => {
    const vseed: VSeed = {
      chartType: 'line',
      dataset: [
        { date: '2024', region: '华东大区', profit: 120 },
        { date: '2025', region: '华北大区', profit: 180 },
      ],
      dimensions: [
        { id: 'date', encoding: 'xAxis' },
        { id: 'region', encoding: 'column' },
      ],
      measures: [{ id: 'profit', encoding: 'yAxis' }],
    }

    const spec = Builder.from(vseed).build() as PivotChartConstructorOptions
    expect(spec.autoWrapText).toBe(true)
    expect(spec.columns).toHaveLength(1)
  })
})
