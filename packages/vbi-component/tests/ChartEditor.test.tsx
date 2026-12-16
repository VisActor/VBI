import { describe, expect, rs, test } from '@rstest/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createVBI } from '@visactor/vbi'
import { StrictMode, useState } from 'react'

import { Button } from '../src/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../src/components/ui/tooltip'
import {
  ChartEditor,
  ChartEditorStoreProvider,
  createChartEditorStore,
  createChartSession,
  initialConfig,
  QueryActions,
  useChartEditorStore,
  VisualQueryEditor,
} from '../src'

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
    expect(view.container.querySelector('[data-workbench-card="query"]')).toBeInTheDocument()
    expect(view.container.querySelector('[data-workbench-card="preview"]')).toBeInTheDocument()
    const root = view.container.querySelector('.vbi-ce')!
    expect(root).toHaveAttribute('data-theme', 'light')

    // Wait for initial VQuery execution and canvas render
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'column')
    })

    // Shelf add controls are compact icon-only buttons with tooltips & accessible labels
    expect(screen.getByRole('button', { name: '向维度添加字段' })).toHaveTextContent('')
    expect(screen.getByRole('button', { name: '向指标添加字段' })).toHaveTextContent('')
    expect(screen.getByRole('button', { name: '向明细筛选添加字段' })).toHaveTextContent('')
    expect(screen.getByRole('button', { name: '向结果筛选添加字段' })).toHaveTextContent('')

    // Shelf AND/OR toggle switches directly on click without opening a menu
    const whereLogicToggle = screen.getByRole('button', { name: '明细筛选 · 满足全部条件（AND） · 点击切换 AND / OR' })
    expect(whereLogicToggle).toHaveTextContent('AND')
    fireEvent.click(whereLogicToggle)
    expect(screen.getByRole('button', { name: '明细筛选 · 满足任一条件（OR） · 点击切换 AND / OR' })).toHaveTextContent(
      'OR',
    )
    fireEvent.click(screen.getByRole('button', { name: '明细筛选 · 满足任一条件（OR） · 点击切换 AND / OR' }))
    expect(
      screen.getByRole('button', { name: '明细筛选 · 满足全部条件（AND） · 点击切换 AND / OR' }),
    ).toHaveTextContent('AND')

    // Switch chart type to waterfall via ChartPicker -> ChartDirectory
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 柱状图' }))
    const waterfallOption = await screen.findByRole('option', { name: '瀑布图' })
    expect(screen.queryByRole('button', { name: '动态竞赛' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '动态条形图' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '箱线图' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '直方图' })).not.toBeInTheDocument()
    fireEvent.click(waterfallOption)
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

    // Toggle between light and dark theme via converged toolbar more-actions menu
    const openMoreMenu = () => {
      const trigger = screen.getByTestId('toolbar-more-menu')
      fireEvent.keyDown(trigger, { key: 'Enter' })
    }
    openMoreMenu()
    fireEvent.click(await screen.findByTestId('theme-toggle'))
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root).toHaveClass('vbi-ce-dark')
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-theme', 'dark')
    })

    openMoreMenu()
    fireEvent.click(await screen.findByTestId('theme-toggle'))
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(root).not.toHaveClass('vbi-ce-dark')
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-theme', 'light')
    })

    // Switch to table and toggle detail mode on/off
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 瀑布图' }))
    fireEvent.click(await screen.findByRole('option', { name: '表格' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'table')
    })
    const detailSwitch = screen.getByRole('switch')
    fireEvent.click(detailSwitch)
    expect(detailSwitch).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(detailSwitch)
    expect(detailSwitch).toHaveAttribute('aria-checked', 'false')

    // Switch locale to Japanese via converged toolbar menu -> Language submenu
    openMoreMenu()
    const localeTrigger = await screen.findByTestId('locale-switcher')
    fireEvent.keyDown(localeTrigger, { key: 'ArrowRight' })
    const jaOption = await screen.findByRole('menuitemradio', { name: '日本語' })
    fireEvent.click(jaOption)
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-locale', 'ja-JP')
    })

    // Sidebar field type filter & search/clear
    const sidebar = within(view.container.querySelector('aside')!)
    const typeFilterTrigger = sidebar.getByRole('button', { name: /全部类型|すべて/ })
    fireEvent.pointerDown(typeFilterTrigger, { button: 0, ctrlKey: false })
    fireEvent.keyDown(typeFilterTrigger, { key: 'Enter' })
    const numOption = await screen.findByRole('menuitemradio', { name: '数値' })
    fireEvent.click(numOption)
    expect(sidebar.getByRole('button', { name: 'sales' })).toBeInTheDocument()
    expect(sidebar.queryByRole('button', { name: 'province' })).not.toBeInTheDocument()

    fireEvent.pointerDown(sidebar.getByRole('button', { name: /数値/ }), { button: 0, ctrlKey: false })
    fireEvent.keyDown(sidebar.getByRole('button', { name: /数値/ }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /すべて/ }))
    expect(sidebar.getByRole('button', { name: 'province' })).toBeInTheDocument()

    const searchInput = sidebar.getByPlaceholderText('フィールドを検索')
    fireEvent.change(searchInput, { target: { value: 'profit' } })
    expect(sidebar.getByRole('button', { name: 'profit' })).toBeInTheDocument()
    expect(sidebar.queryByRole('button', { name: 'province' })).not.toBeInTheDocument()
    fireEvent.click(sidebar.getByRole('button', { name: 'クリア' }))
    expect(sidebar.getByRole('button', { name: 'province' })).toBeInTheDocument()

    // Row limit commit via Enter, blur, and empty reset
    const limitInput = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.change(limitInput, { target: { value: '250' } })
    fireEvent.keyDown(limitInput, { key: 'Enter' })
    fireEvent.blur(limitInput)
    const updatedLimitInput = screen.getByRole('spinbutton') as HTMLInputElement
    expect(updatedLimitInput.value).toBe('250')
    fireEvent.change(updatedLimitInput, { target: { value: '' } })
    fireEvent.blur(updatedLimitInput)
    expect((screen.getByRole('spinbutton') as HTMLInputElement).value).toBe('100000')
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
        chartTheme='dark'
        hideLocale
        hideTheme
      />,
    )
    expect(screen.getByTestId('vbi-chart-editor-view')).toBeInTheDocument()
    const root = view.container.querySelector('.vbi-ce') as HTMLElement
    expect(root).toHaveAttribute('data-theme', 'dark')

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'bar')
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-theme', 'dark')
    })
    const initialCalls = querySpy.mock.calls.length
    expect(initialCalls).toBe(1)

    // Controlled updates to theme/locale must sync UI without re-querying external builder
    view.rerender(
      <ChartEditor builder={builder} mode='edit' border={false} locale='zh-CN' theme='light' hideLocale hideTheme />,
    )
    expect(screen.getByTestId('vbi-chart-editor')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByTestId('toolbar-more-menu'), { key: 'Enter' })
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument()
    })
    expect(screen.queryByTestId('locale-switcher')).not.toBeInTheDocument()
    expect(screen.queryByTestId('theme-toggle')).not.toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(root).toHaveAttribute('data-theme', 'light')
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-locale', 'zh-CN')
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-theme', 'light')
    })
    expect(querySpy.mock.calls.length).toBe(initialCalls)

    // External builder LRU query cache: switch bar -> line (queries once), then Undo back to bar (0 extra queries!)
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 条形图' }))
    fireEvent.click(await screen.findByRole('option', { name: '折线图' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'line')
    })
    const callsAfterLine = querySpy.mock.calls.length
    expect(callsAfterLine).toBeGreaterThan(initialCalls)

    fireEvent.click(screen.getByRole('button', { name: '撤销' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'bar')
    })
    expect(querySpy.mock.calls.length).toBe(callsAfterLine)
  })

  test('remains fully interactive under React StrictMode double-mount lifecycle', async () => {
    render(
      <StrictMode>
        <ChartEditor initialDataset={sampleDataset} locale='zh-CN' theme='light' />
      </StrictMode>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'column')
    })

    // Switching chart type & undoing under StrictMode verifies session was not prematurely destroyed
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 柱状图' }))
    fireEvent.click(await screen.findByRole('option', { name: '折线图' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'line')
    })

    fireEvent.click(screen.getByRole('button', { name: '撤销' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'column')
    })
  })

  test('Zustand ChartEditorStore isolates multiple instances and triggers 0 rerenders on unrelated slices', () => {
    const fields = [
      { id: 'province', name: 'province', type: 'string' as const },
      { id: 'sales', name: 'sales', type: 'number' as const },
    ]
    const sessionA = createChartSession(initialConfig(fields))
    const sessionB = createChartSession(initialConfig(fields))
    const emptyQuery = {
      output: undefined,
      searchFilterValues: undefined,
      canvas: undefined,
      loadingRows: false,
      error: undefined,
      hasFields: true,
      retry: () => {},
    }
    const storeA = createChartEditorStore(sessionA, emptyQuery)
    const storeB = createChartEditorStore(sessionB, emptyQuery)

    let dimRenders = 0
    let whereRenders = 0
    let chartTypeRenders = 0

    function DimProbe() {
      dimRenders += 1
      const dims = useChartEditorStore((s) => s.config.dimensions)
      return <span data-testid='dim-count'>{dims.length}</span>
    }
    function WhereProbe() {
      whereRenders += 1
      const where = useChartEditorStore((s) => s.config.whereFilter)
      return <span data-testid='where-count'>{where.conditions.length}</span>
    }
    function ChartTypeProbe() {
      chartTypeRenders += 1
      const chartType = useChartEditorStore((s) => s.config.chartType)
      return <span data-testid='chart-type'>{chartType}</span>
    }

    render(
      <ChartEditorStoreProvider store={storeA} session={sessionA}>
        <DimProbe />
        <WhereProbe />
        <ChartTypeProbe />
      </ChartEditorStoreProvider>,
    )

    expect(dimRenders).toBe(1)
    expect(whereRenders).toBe(1)
    expect(chartTypeRenders).toBe(1)

    // Edit whereFilter in storeA: ONLY WhereProbe should re-render; storeB remains untouched
    act(() => {
      storeA.getState().edit((current) => ({
        ...current,
        whereFilter: {
          ...current.whereFilter,
          conditions: [{ id: 'f1', field: 'province', op: '=', value: 'Beijing' }],
        },
      }))
    })

    expect(screen.getByTestId('where-count')).toHaveTextContent('1')
    expect(whereRenders).toBe(2)
    expect(dimRenders).toBe(1)
    expect(chartTypeRenders).toBe(1)
    expect(storeB.getState().config.whereFilter.conditions).toHaveLength(0)

    // Pushing an async query update triggers 0 rerenders on config subscribers
    act(() => {
      storeA.getState().setQuery({ ...emptyQuery, loadingRows: true })
    })
    expect(dimRenders).toBe(1)
    expect(whereRenders).toBe(2)
    expect(chartTypeRenders).toBe(1)

    // Render-budget guardrail: toggling dark mode triggers 0 rerenders on config/query slices
    act(() => {
      storeA.getState().setThemeMode('dark')
    })
    expect(storeA.getState().resolvedChartTheme).toBe('dark')
    expect(dimRenders).toBe(1)
    expect(whereRenders).toBe(2)
    expect(chartTypeRenders).toBe(1)

    sessionA.destroy()
    sessionB.destroy()
  })

  test('virtualizes wide sidebar schemas (>40 expanded fields) while preserving search', async () => {
    const dimCols = Array.from({ length: 120 }, (_, i) => `dim_${i + 1}`)
    const columns = [...dimCols, 'sales']
    const rows = [[...dimCols.map((_, i) => `v_${i}`), 100]]
    const view = render(<ChartEditor initialDataset={{ columns, rows }} locale='zh-CN' theme='light' />)

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toBeInTheDocument()
    })

    const sidebar = within(view.container.querySelector('aside')!)
    fireEvent.click(sidebar.getByRole('button', { name: /展开全部/ }))

    // Virtualized container mounts only a viewport window instead of all 120 draggable field buttons
    const virtualList = view.container.querySelector('[data-virtualized-fields="120"]')
    expect(virtualList).toBeInTheDocument()
    const mountedButtons = virtualList!.querySelectorAll('button')
    expect(mountedButtons.length).toBeGreaterThan(0)
    expect(mountedButtons.length).toBeLessThan(40)

    // Searching finds fields far outside the initial viewport window
    const searchInput = sidebar.getByPlaceholderText('搜索字段')
    fireEvent.change(searchInput, { target: { value: 'dim_115' } })
    expect(sidebar.getByRole('button', { name: 'dim_115' })).toBeInTheDocument()
  })

  test('VisualQueryEditor works standalone with custom composable children preview slot', async () => {
    const fields = [
      { id: 'province', name: 'province', type: 'string' as const },
      { id: 'sales', name: 'sales', type: 'number' as const },
    ]

    function StandaloneHarness() {
      const [config, setConfig] = useState(() => initialConfig(fields))
      return (
        <VisualQueryEditor
          fields={fields}
          config={config}
          canUndo={false}
          canRedo={false}
          undo={() => {}}
          redo={() => {}}
          changeChartType={(chartType) => setConfig((prev) => ({ ...prev, chartType }))}
          onChange={(edit) => setConfig((prev) => (typeof edit === 'function' ? edit(prev) : edit))}
        >
          <div data-testid='custom-preview'>
            {config.chartType}:{config.whereFilter.op}:{config.limit}
          </div>
        </VisualQueryEditor>
      )
    }

    render(<StandaloneHarness />)
    expect(screen.getByTestId('custom-preview')).toHaveTextContent('column:and:1000')

    // Toggle whereFilter AND -> OR and update chart type directly inside standalone VisualQueryEditor
    fireEvent.click(screen.getByRole('button', { name: '明细筛选 · 满足全部条件（AND） · 点击切换 AND / OR' }))
    expect(screen.getByTestId('custom-preview')).toHaveTextContent('column:or:1000')

    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 柱状图' }))
    fireEvent.click(await screen.findByRole('option', { name: '折线图' }))
    expect(screen.getByTestId('custom-preview')).toHaveTextContent('line:or:1000')
  })

  test('renders non-flickering tooltip content (pointer-events-none) and transition-colors buttons', () => {
    const view = render(
      <>
        <TooltipProvider delayDuration={0}>
          <Tooltip open>
            <TooltipTrigger asChild>
              <Button variant='ghost' size='icon-sm'>
                Hover target
              </Button>
            </TooltipTrigger>
            <TooltipContent>编辑明细筛选</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider delayDuration={0} disableHoverableContent={false}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant='ghost'>Override provider</Button>
            </TooltipTrigger>
            <TooltipContent>Hoverable</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </>,
    )

    const trigger = screen.getByRole('button', { name: 'Hover target' })
    expect(trigger.className).toContain('transition-colors')
    expect(trigger.className).not.toContain('transition-all')

    const content = view.baseElement.querySelector("[data-slot='tooltip-content']")
    expect(content).toBeInTheDocument()
    expect(content?.className).toContain('pointer-events-none')
    expect(content?.className).not.toContain('animate-in')
    expect(content?.className).not.toContain('animate-out')
  })

  test('renders standalone composable QueryActions with disabled and ready export states', () => {
    const fields = [
      { id: 'province', name: 'province', type: 'string' as const },
      { id: 'sales', name: 'sales', type: 'number' as const },
    ]
    const config = initialConfig(fields)
    const view = render(
      <TooltipProvider>
        <QueryActions config={config} output={undefined} readPng={null} />
      </TooltipProvider>,
    )
    expect(screen.getByRole('button', { name: '下载图表数据（CSV）' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '导出图片' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '复制图片' })).toBeDisabled()

    view.rerender(
      <TooltipProvider>
        <QueryActions
          config={config}
          output={{
            seed: {
              chartType: 'column',
              dataset: [{ province: 'Beijing', sales: 1200 }],
            },
          }}
          readPng={() => 'data:image/png;base64,AA=='}
        />
      </TooltipProvider>,
    )
    expect(screen.getByRole('button', { name: '下载图表数据（CSV）' })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: '导出图片' })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: '复制图片' })).not.toBeDisabled()
  })
})
