import { describe, expect, rs, test } from '@rstest/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createVBI } from '@visactor/vbi'

import { ChartEditor } from '../src'

rs.mock('../src/render/QueryCanvas', () => ({
  default: ({ seed, theme, chartTheme, locale }: any) => (
    <div
      data-testid='mock-query-canvas'
      data-chart-type={seed?.chartType}
      data-theme={theme}
      data-chart-theme={chartTheme}
      data-locale={locale}
    />
  ),
}))

const sampleDataset = {
  columns: ['province', 'order_date', 'sales', 'profit'],
  rows: [
    ['Beijing', '2025-01-01', 1200, 320],
    ['Shanghai', '2025-01-02', 980, 210],
    ['Beijing', '2025-01-03', 840, 190],
  ],
}

describe('ChartEditor UI component', () => {
  test('renders Magibook-style workbench, switches chart types (including waterfall & gauges), locales, and shadcn themes', async () => {
    const view = render(<ChartEditor initialDataset={sampleDataset} locale='zh-CN' theme='light' />)

    expect(screen.getByTestId('vbi-chart-editor')).toBeInTheDocument()
    const root = view.container.querySelector('.vbi-ce')!
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(root).toHaveAttribute('data-shadcn-theme', 'mauve')

    // Wait for initial VQuery execution and canvas render
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'column')
    })

    // Unified shelf add buttons stay labeled with role-specific text even when shelves contain chips
    expect(screen.getByRole('button', { name: '向维度添加字段' })).toHaveTextContent('添加维度')
    expect(screen.getByRole('button', { name: '向指标添加字段' })).toHaveTextContent('添加指标')
    expect(screen.getByRole('button', { name: '向明细筛选添加字段' })).toHaveTextContent('添加筛选')
    expect(screen.getByRole('button', { name: '向结果筛选添加字段' })).toHaveTextContent('添加筛选')

    // Switch chart type to waterfall via ChartPicker -> ChartDirectory
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 柱状图' }))
    fireEvent.click(await screen.findByRole('option', { name: '瀑布图' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'waterfall')
    })

    // Switch chart type to gaugeSegment
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 瀑布图' }))
    fireEvent.click(await screen.findByRole('option', { name: '分段仪表盘' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'gaugeSegment')
    })

    // Undo back to waterfall
    fireEvent.click(screen.getByRole('button', { name: '撤销' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'waterfall')
    })

    // Open shadcn theme customizer and switch to dark mode + violet preset + radius 0.5
    fireEvent.click(screen.getByTestId('shadcn-theme-trigger'))
    fireEvent.click(await screen.findByRole('button', { name: '深色' }))
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root).toHaveClass('vbi-ce-dark')

    fireEvent.click(screen.getByRole('button', { name: '紫罗兰' }))
    expect(root).toHaveAttribute('data-shadcn-theme', 'violet')
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-theme', 'shadcn-violet-dark')
    })

    // Close theme popover before opening locale switcher
    fireEvent.click(screen.getByTestId('shadcn-theme-trigger'))

    // Switch locale to Japanese via LocaleSwitcher
    const localeTrigger = screen.getByTestId('locale-switcher')
    fireEvent.pointerDown(localeTrigger, { button: 0, ctrlKey: false })
    fireEvent.keyDown(localeTrigger, { key: 'Enter' })
    const jaOption = await screen.findByRole('menuitemradio', { name: '日本語' })
    fireEvent.click(jaOption)
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-locale', 'ja-JP')
    })

    // Sidebar field search & clear
    const sidebar = within(view.container.querySelector('aside')!)
    const searchInput = sidebar.getByPlaceholderText('フィールドを検索')
    fireEvent.change(searchInput, { target: { value: 'profit' } })
    expect(sidebar.getByRole('button', { name: 'profit' })).toBeInTheDocument()
    expect(sidebar.queryByRole('button', { name: 'province' })).not.toBeInTheDocument()
    fireEvent.click(sidebar.getByRole('button', { name: 'クリア' }))
    expect(sidebar.getByRole('button', { name: 'province' })).toBeInTheDocument()
  })

  test('collapses long dimension groups in the sidebar and toggles expand/collapse', async () => {
    const wideDataset = {
      columns: [
        'dim_1',
        'dim_2',
        'dim_3',
        'dim_4',
        'dim_5',
        'dim_6',
        'dim_7',
        'dim_8',
        'dim_9',
        'dim_10',
        'sales',
        'profit',
      ],
      rows: [['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 100, 30]],
    }
    const view = render(<ChartEditor initialDataset={wideDataset} locale='zh-CN' theme='light' />)
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toBeInTheDocument()
    })

    const sidebar = within(view.container.querySelector('aside')!)
    expect(sidebar.getByRole('button', { name: 'dim_1' })).toBeInTheDocument()
    expect(sidebar.queryByRole('button', { name: 'dim_9' })).not.toBeInTheDocument()
    expect(sidebar.getByRole('button', { name: 'sales' })).toBeInTheDocument()

    // Expand all dimensions
    fireEvent.click(sidebar.getByRole('button', { name: /展开全部/ }))
    expect(sidebar.getByRole('button', { name: 'dim_9' })).toBeInTheDocument()
    expect(sidebar.getByRole('button', { name: 'dim_10' })).toBeInTheDocument()

    // Collapse back
    fireEvent.click(sidebar.getByRole('button', { name: '收起' }))
    expect(sidebar.queryByRole('button', { name: 'dim_9' })).not.toBeInTheDocument()
  })

  test('supports external VBIChartBuilder in view and edit modes without re-querying on theme/locale changes', async () => {
    const querySpy = rs.fn(async () => ({
      dataset: [
        { region: 'East', sales: 500 },
        { region: 'West', sales: 300 },
      ],
    }))
    const vbi = createVBI()
    vbi.connectors.register('custom-test-connector', async () => ({
      discoverSchema: async () => [
        { name: 'region', type: 'string' },
        { name: 'sales', type: 'number' },
      ],
      query: querySpy,
    }))
    const builder = vbi.chart.create(vbi.chart.createEmpty('custom-test-connector'))
    builder.chartType.changeChartType('bar')
    builder.dimensions.add('region', (d) => d.setAlias('Region'))
    builder.measures.add('sales', (m) => m.setAlias('Sales'))

    const view = render(
      <ChartEditor
        builder={builder}
        mode='view'
        border={false}
        locale='en-US'
        theme='dark'
        themePreset='neutral'
        radius={0.5}
        chartTheme='dark'
        hideLocale
        hideTheme
      />,
    )
    expect(screen.getByTestId('vbi-chart-editor-view')).toBeInTheDocument()
    const root = view.container.querySelector('.vbi-ce') as HTMLElement
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root).toHaveAttribute('data-shadcn-theme', 'neutral')
    expect(root.style.getPropertyValue('--radius')).toBe('0.5rem')

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'bar')
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-theme', 'dark')
    })
    const initialCalls = querySpy.mock.calls.length
    expect(initialCalls).toBe(1)

    // Controlled updates to theme/locale/themePreset/radius must sync UI without re-querying external builder
    view.rerender(
      <ChartEditor
        builder={builder}
        mode='edit'
        border={false}
        locale='zh-CN'
        theme='light'
        themePreset='emerald'
        radius={0.3}
        hideLocale
        hideTheme
      />,
    )
    expect(screen.getByTestId('vbi-chart-editor')).toBeInTheDocument()
    expect(screen.queryByTestId('locale-switcher')).not.toBeInTheDocument()
    expect(screen.queryByTestId('shadcn-theme-trigger')).not.toBeInTheDocument()
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(root).toHaveAttribute('data-shadcn-theme', 'emerald')
    expect(root.style.getPropertyValue('--radius')).toBe('0.3rem')
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-locale', 'zh-CN')
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-theme', 'light')
    })
    expect(querySpy.mock.calls.length).toBe(initialCalls)
  })
})
