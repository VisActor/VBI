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

    // Switch chart type to gaugeSegment directly without closing ChartPicker popover
    expect(screen.getByRole('dialog', { name: '图表类型' })).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('option', { name: '分段仪表盘' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'gaugeSegment')
    })
    expect(screen.getByRole('dialog', { name: '图表类型' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: '图表类型' }), { key: 'Escape' })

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

    // Enter & exit browser-page fullscreen via menu and Escape (never calling desktop requestFullscreen)
    const requestFullscreenSpy = rs.fn()
    Object.defineProperty(root, 'requestFullscreen', { value: requestFullscreenSpy, configurable: true })
    openMoreMenu()
    fireEvent.click(await screen.findByTestId('fullscreen-toggle'))
    expect(requestFullscreenSpy).not.toHaveBeenCalled()
    expect(root).toHaveAttribute('data-fullscreen', 'true')
    expect(root.className).toContain('fixed')
    expect(root.className).toContain('inset-0')
    expect(document.body.style.overflow).toBe('hidden')

    openMoreMenu()
    const exitFsItem = await screen.findByTestId('fullscreen-toggle')
    expect(exitFsItem).toHaveTextContent('退出全屏')
    fireEvent.click(exitFsItem)
    expect(root).not.toHaveAttribute('data-fullscreen')
    expect(document.body.style.overflow).toBe('')

    openMoreMenu()
    fireEvent.click(await screen.findByTestId('fullscreen-toggle'))
    expect(root).toHaveAttribute('data-fullscreen', 'true')
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(root).not.toHaveAttribute('data-fullscreen')
    expect(document.body.style.overflow).toBe('')

    // Switch to table and toggle detail mode on/off from the right-side toolbar menu (not directly in main toolbar)
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 瀑布图' }))
    fireEvent.click(await screen.findByRole('option', { name: '表格' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'table')
    })
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    openMoreMenu()
    const detailSwitch = await screen.findByRole('switch')
    expect(screen.getByTestId('detail-mode-menu-item')).toBeInTheDocument()
    fireEvent.click(detailSwitch)
    expect(detailSwitch).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(detailSwitch)
    expect(detailSwitch).toHaveAttribute('aria-checked', 'false')
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })

    // Switch locale to Japanese via converged toolbar menu -> Language submenu
    openMoreMenu()
    const localeTrigger = await screen.findByTestId('locale-switcher')
    fireEvent.keyDown(localeTrigger, { key: 'ArrowRight' })
    const jaOption = await screen.findByRole('menuitemradio', { name: '日本語' })
    fireEvent.click(jaOption)
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-locale', 'ja-JP')
    })

    // Sidebar field type filter is icon-only, and the top sidebar row pairs the chart picker with the collapse icon
    const sidebarEl = view.container.querySelector('aside')!
    const sidebar = within(sidebarEl)
    const typeFilterTrigger = sidebar.getByRole('button', { name: /全部类型|すべて/ })
    expect(typeFilterTrigger).toHaveTextContent('')
    const collapseBtn = sidebar.getByRole('button', { name: /收起字段面板|フィールドパネルを折りたたむ/ })
    expect(collapseBtn).toHaveTextContent('')
    const sidebarChartTrigger = sidebar.getByRole('button', { name: /图表类型|チャートタイプ/ })
    expect(sidebarChartTrigger.nextElementSibling).toBe(collapseBtn)

    // Drag-resize and keyboard-resize the sidebar divider, then double-click to reset
    const resizer = view.container.querySelector('[data-sidebar-resizer]') as HTMLElement
    expect(resizer).toBeInTheDocument()
    fireEvent(resizer, new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, clientX: 220 }))
    fireEvent(window, new MouseEvent('pointermove', { bubbles: true, clientX: 300 }))
    expect(sidebarEl.style.width).toBe('300px')
    fireEvent(window, new MouseEvent('pointerup', { bubbles: true }))
    fireEvent.keyDown(resizer, { key: 'ArrowLeft' })
    expect(sidebarEl.style.width).toBe('284px')
    fireEvent.keyDown(resizer, { key: 'ArrowRight' })
    expect(sidebarEl.style.width).toBe('300px')
    fireEvent.keyDown(resizer, { key: 'Home' })
    expect(sidebarEl.style.width).toBe('168px')
    fireEvent.keyDown(resizer, { key: 'End' })
    expect(sidebarEl.style.width).toBe('420px')
    fireEvent.doubleClick(resizer)
    expect(sidebarEl.style.width).toBe('')

    // Collapse sidebar via collapse icon and expand back via toolbar expand icon
    fireEvent.click(collapseBtn)
    expect(sidebarEl).toHaveAttribute('data-sidebar-collapsed', 'true')
    expect(view.container.querySelector('[data-sidebar-resizer]')).not.toBeInTheDocument()
    const expandBtn = screen.getByRole('button', { name: /展开字段面板|フィールドパネルを展開/ })
    fireEvent.click(expandBtn)
    expect(sidebarEl).toHaveAttribute('data-sidebar-collapsed', 'false')
    expect(view.container.querySelector('[data-sidebar-resizer]')).toBeInTheDocument()

    // Sidebar field type filter & search/clear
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
    // Controlled mode='view' without onModeChange must stay in view mode when Edit is clicked
    fireEvent.click(screen.getByTestId('mode-toggle-edit'))
    expect(screen.getByTestId('vbi-chart-editor-view')).toHaveAttribute('data-mode', 'view')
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

  test('supports interactive preview (view) mode with chart/dim/measure switching, editable filters, hover logic highlighting, and smooth mode toggling', async () => {
    const vbi = createVBI()
    vbi.connectors.register('preview-mode-connector', async () => ({
      discoverSchema: async () => [
        { name: 'area', type: 'string' },
        { name: 'product_type', type: 'string' },
        { name: 'customer_type', type: 'string' },
        { name: 'sales', type: 'number' },
        { name: 'profit', type: 'number' },
      ],
      query: async ({ queryDSL }) => {
        const selectAlias = (queryDSL.select?.[0] as { alias?: string } | undefined)?.alias
        if (selectAlias === 'filter_value') {
          return {
            dataset: [{ filter_value: '公司' }, { filter_value: '消费者' }, { filter_value: '小型企业' }],
          }
        }
        return {
          dataset: [
            { area: '华东', product_type: '技术', sales: 1200, profit: 300 },
            { area: '华北', product_type: '家具', sales: 900, profit: 180 },
          ],
        }
      },
    }))
    const builder = vbi.chart.create(vbi.chart.createEmpty('preview-mode-connector'))
    builder.chartType.changeChartType('columnParallel')
    builder.dimensions.add('area', (d) => d.setAlias('area').setEncoding('xAxis'))
    builder.dimensions.add('product_type', (d) => d.setAlias('product_type').setEncoding('color'))
    builder.measures.add('sales', (m) => m.setAlias('sales').setEncoding('yAxis'))
    builder.whereFilter.add('customer_type', (f) => f.setOperator('in').setValue(['公司', '消费者']))
    builder.whereFilter.add('sales', (f) => f.setOperator('gt').setValue(500))
    builder.whereFilter.add('profit', (f) => f.setOperator('gt').setValue(100))

    const onModeChange = rs.fn()
    const view = render(
      <ChartEditor builder={builder} defaultMode='view' onModeChange={onModeChange} locale='zh-CN' theme='light' />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'columnParallel')
    })

    // View mode shows compact preview header + dedicated filter rows (edit-only: no add or remove controls)
    expect(screen.getByTestId('vbi-chart-editor-view')).toHaveAttribute('data-mode', 'view')
    expect(view.container.querySelector('[data-slot="workbench-shelves-drawer"]')).toHaveAttribute(
      'data-state',
      'closed',
    )
    expect(view.container.querySelector('aside')).toHaveAttribute('data-sidebar-collapsed', 'true')
    const filterSummary = screen.getByTestId('view-filter-summary')
    expect(filterSummary).not.toHaveTextContent('明细筛选')
    expect(filterSummary).toHaveTextContent('customer_type 属于 2 个值')
    expect(filterSummary).toHaveTextContent('sales 大于 500')
    expect(filterSummary).toHaveTextContent('profit 大于 100')
    // Preview mode forbids adding or deleting filters; no divider when only whereFilter is present
    expect(within(filterSummary).queryByTestId('view-filter-divider')).not.toBeInTheDocument()
    expect(within(filterSummary).queryByRole('button', { name: /移除/ })).not.toBeInTheDocument()
    expect(within(filterSummary).queryByRole('button', { name: '添加筛选条件' })).not.toBeInTheDocument()

    const visibleViewChips = within(filterSummary).getAllByTestId('view-filter-chip')
    expect(visibleViewChips).toHaveLength(3)
    const firstChipId = visibleViewChips[0].getAttribute('data-filter-id')!
    const thirdChipId = visibleViewChips[2].getAttribute('data-filter-id')!

    // Focusing/hovering a specific preview filter chip reveals full whereFilter logic with top-left role label AND highlights only that chip
    fireEvent.focus(visibleViewChips[0])
    await waitFor(() => {
      const logicTooltip = view.baseElement.querySelector(
        '[data-slot="tooltip-content"] > [data-slot="filter-tree-expression"]',
      )!
      expect(logicTooltip).toBeInTheDocument()
      expect(logicTooltip.querySelector('[data-slot="filter-tree-expression-label"]')).toHaveTextContent('明细筛选')
      expect(logicTooltip).toHaveTextContent('customer_type 属于 ("公司", "消费者")')
      expect(logicTooltip).toHaveTextContent('sales 大于 500')
      expect(logicTooltip).toHaveTextContent('profit 大于 100')
      const highlighted = logicTooltip.querySelectorAll('[data-highlighted="true"]')
      expect(highlighted).toHaveLength(1)
      expect(highlighted[0]).toHaveAttribute('data-clause-id', firstChipId)
    })
    fireEvent.blur(visibleViewChips[0])

    // Focusing the 3rd filter chip highlights only the 3rd condition
    fireEvent.focus(visibleViewChips[2])
    await waitFor(() => {
      const logicTooltip = view.baseElement.querySelector(
        '[data-slot="tooltip-content"] > [data-slot="filter-tree-expression"]',
      )!
      expect(logicTooltip).toBeInTheDocument()
      const highlighted = logicTooltip.querySelectorAll('[data-highlighted="true"]')
      expect(highlighted).toHaveLength(1)
      expect(highlighted[0]).toHaveAttribute('data-clause-id', thirdChipId)
    })
    fireEvent.blur(visibleViewChips[2])

    // Preview mode allows editing an existing filter condition directly on click
    fireEvent.click(visibleViewChips[1])
    const conditionDialog = await screen.findByRole('dialog', { name: '明细筛选 · sales' })
    const valueInput = within(conditionDialog).getByLabelText('搜索可用值')
    fireEvent.change(valueInput, { target: { value: '800' } })
    fireEvent.click(within(conditionDialog).getByRole('button', { name: '应用' }))
    await waitFor(() => {
      expect(within(filterSummary).getByRole('button', { name: 'sales 大于 800' })).toBeInTheDocument()
    })
    expect((builder.build().whereFilter.conditions[1] as { value?: unknown }).value).toBe(800)

    // Quick dimension & measure pickers display all selected fields in full (no "+1" truncation badge) and reuse pure-white FieldPicker
    const dimPickerBtn = screen.getByTestId('view-dimension-picker')
    expect(dimPickerBtn).toHaveTextContent('area · product_type')
    expect(dimPickerBtn).not.toHaveTextContent('+1')
    fireEvent.click(dimPickerBtn)
    const dimPopover = screen.getByRole('option', { name: 'area' }).closest('[data-slot="popover-content"]')!
    expect(dimPopover).toHaveClass('bg-popover')
    expect(dimPopover).not.toHaveClass('bg-shell')
    expect(await screen.findByRole('option', { name: 'area' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('option', { name: 'product_type' })).toHaveAttribute('data-active', 'true')
    const customerTypeOption = screen.getByRole('option', { name: 'customer_type' })
    expect(customerTypeOption).not.toHaveAttribute('data-active')

    fireEvent.click(customerTypeOption)
    expect(builder.build().dimensions).toHaveLength(3)
    expect(builder.build().dimensions[2]).toMatchObject({ field: 'customer_type' })
    // Popover stays open and newly toggled option shows active state
    expect(screen.getByRole('option', { name: 'customer_type' })).toHaveAttribute('data-active', 'true')

    // Clicking again removes it
    fireEvent.click(screen.getByRole('option', { name: 'customer_type' }))
    expect(builder.build().dimensions).toHaveLength(2)
    expect(screen.getByRole('option', { name: 'customer_type' })).not.toHaveAttribute('data-active')
    fireEvent.keyDown(screen.getByRole('option', { name: 'area' }), { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('option', { name: 'area' })).not.toBeInTheDocument()
    })

    fireEvent.click(screen.getByTestId('view-measure-picker'))
    expect(await screen.findByRole('option', { name: 'sales' })).toHaveAttribute('data-active', 'true')
    fireEvent.click(screen.getByRole('option', { name: 'profit' }))
    expect(builder.build().measures).toHaveLength(2)
    expect(builder.build().measures[1]).toMatchObject({ field: 'profit' })
    expect(screen.getByTestId('view-measure-picker')).toHaveTextContent('求和(sales) · 求和(profit)')
    expect(screen.getByRole('option', { name: 'profit' })).toHaveAttribute('data-active', 'true')

    fireEvent.click(screen.getByRole('option', { name: 'profit' }))
    expect(builder.build().measures).toHaveLength(1)
    expect(screen.getByRole('option', { name: 'profit' })).not.toHaveAttribute('data-active')
    fireEvent.keyDown(screen.getByRole('option', { name: 'sales' }), { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('option', { name: 'sales' })).not.toBeInTheDocument()
    })

    // View-mode overflow menu hides edit-only Detail Mode
    fireEvent.keyDown(screen.getByTestId('toolbar-more-menu'), { key: 'Enter' })
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument()
    })
    expect(screen.queryByTestId('detail-mode-menu-item')).not.toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    // Click Edit -> smoothly transitions into edit mode without unmounting canvas
    fireEvent.click(screen.getByTestId('mode-toggle-edit'))
    expect(onModeChange).toHaveBeenCalledWith('edit')
    expect(screen.getByTestId('vbi-chart-editor')).toHaveAttribute('data-mode', 'edit')
    expect(view.container.querySelector('[data-slot="workbench-shelves-drawer"]')).toHaveAttribute('data-state', 'open')
    expect(view.container.querySelector('aside')).toHaveAttribute('data-sidebar-collapsed', 'false')

    // Edit mode hover/focus on a shelf filter chip also shows full shelf logic with top-left role label AND highlights that specific filter
    const editFilterBtn = screen.getByRole('button', { name: 'customer_type 属于 2 个值' })
    const editFilterId = editFilterBtn.getAttribute('data-filter-id')!
    fireEvent.focus(editFilterBtn)
    await waitFor(() => {
      const logicTooltip = view.baseElement.querySelector(
        '[data-slot="tooltip-content"] > [data-slot="filter-tree-expression"]',
      )!
      expect(logicTooltip).toBeInTheDocument()
      expect(logicTooltip.querySelector('[data-slot="filter-tree-expression-label"]')).toHaveTextContent('明细筛选')
      expect(logicTooltip).toHaveTextContent('customer_type 属于 ("公司", "消费者")')
      expect(logicTooltip).toHaveTextContent('profit 大于 100')
      const highlighted = logicTooltip.querySelectorAll('[data-highlighted="true"]')
      expect(highlighted).toHaveLength(1)
      expect(highlighted[0]).toHaveAttribute('data-clause-id', editFilterId)
    })
    fireEvent.blur(editFilterBtn)

    // External builder mode also loads candidate filter values via builder.adapters.query
    fireEvent.click(editFilterBtn)
    expect(await screen.findByRole('option', { name: '小型企业' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    // Click Preview -> transitions smoothly back to view mode
    fireEvent.click(screen.getByTestId('mode-toggle-view'))
    expect(onModeChange).toHaveBeenCalledWith('view')
    expect(screen.getByTestId('vbi-chart-editor-view')).toHaveAttribute('data-mode', 'view')
  })

  test('supports editing and highlighting nested filter groups and having filters in preview and edit modes', async () => {
    const vbi = createVBI()
    vbi.connectors.register('group-preview-connector', async () => ({
      discoverSchema: async () => [
        { name: 'region', type: 'string' },
        { name: 'channel', type: 'string' },
        { name: 'sales', type: 'number' },
      ],
      query: async () => ({ dataset: [{ region: 'East', sales: 500 }] }),
    }))
    const builder = vbi.chart.create(vbi.chart.createEmpty('group-preview-connector'))
    builder.dimensions.add('region', (d) => d.setAlias('Region'))
    builder.measures.add('sales', (m) => m.setAlias('Sales'))
    builder.whereFilter.addGroup('or', (group) => {
      group.add('region', (f) => f.setOperator('=').setValue('East'))
      group.add('channel', (f) => f.setOperator('=').setValue('Online'))
    })
    builder.havingFilter.add('sales', (f) => f.setAggregate({ func: 'sum' }).setOperator('>').setValue(200))

    const view = render(<ChartEditor builder={builder} defaultMode='view' locale='zh-CN' theme='light' />)
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toBeInTheDocument()
    })

    // Preview mode renders the nested filter group, a vertical divider, and the having filter on one scrollable row
    const filterSummary = screen.getByTestId('view-filter-summary')
    expect(filterSummary).toHaveClass('min-h-0', 'overflow-y-auto')
    expect(within(filterSummary).getByTestId('view-filter-divider')).toBeInTheDocument()
    const groupTrigger = within(filterSummary).getByRole('button', { name: /条件组 \(OR\)/ })
    const groupId = groupTrigger.closest('[data-group-id]')!.getAttribute('data-group-id')!

    // Focusing the whereFilter group chip shows ONLY whereFilter logic with its top-left label and highlighted group
    fireEvent.focus(groupTrigger)
    await waitFor(() => {
      const logicTooltip = view.baseElement.querySelector(
        '[data-slot="tooltip-content"] > [data-slot="filter-tree-expression"]',
      )!
      expect(logicTooltip).toBeInTheDocument()
      expect(logicTooltip.querySelector('[data-slot="filter-tree-expression-label"]')).toHaveTextContent('明细筛选')
      expect(logicTooltip).not.toHaveTextContent('结果筛选')
      expect(logicTooltip).not.toHaveTextContent('求和(sales) 大于 200')
      const highlighted = logicTooltip.querySelectorAll('[data-highlighted="true"]')
      expect(highlighted).toHaveLength(1)
      expect(highlighted[0]).toHaveAttribute('data-clause-id', groupId)
    })
    fireEvent.blur(groupTrigger)

    // Focusing the havingFilter chip shows ONLY havingFilter logic with its top-left label
    const havingTrigger = within(filterSummary).getByRole('button', { name: '求和(sales) 大于 200' })
    const havingId = havingTrigger.getAttribute('data-filter-id')!
    fireEvent.focus(havingTrigger)
    await waitFor(() => {
      const logicTooltip = view.baseElement.querySelector(
        '[data-slot="tooltip-content"] > [data-slot="filter-tree-expression"]',
      )!
      expect(logicTooltip).toBeInTheDocument()
      expect(logicTooltip.querySelector('[data-slot="filter-tree-expression-label"]')).toHaveTextContent('结果筛选')
      expect(logicTooltip).not.toHaveTextContent('明细筛选')
      expect(logicTooltip).not.toHaveTextContent('region 等于 East')
      expect(logicTooltip).toHaveTextContent('求和(sales) 大于 200')
      const highlighted = logicTooltip.querySelectorAll('[data-highlighted="true"]')
      expect(highlighted).toHaveLength(1)
      expect(highlighted[0]).toHaveAttribute('data-clause-id', havingId)
    })
    fireEvent.blur(havingTrigger)

    // Clicking the group chip in preview mode opens edit-only FilterGroupPopover (no add, remove, or expand-to-dialog)
    fireEvent.click(groupTrigger)
    const popover = await screen.findByLabelText('条件组 · 明细筛选')
    expect(within(popover).queryByRole('button', { name: '条件' })).not.toBeInTheDocument()
    expect(within(popover).queryByRole('button', { name: '条件组' })).not.toBeInTheDocument()
    expect(within(popover).queryByRole('button', { name: '完整编辑' })).not.toBeInTheDocument()
    expect(within(popover).queryByRole('button', { name: /移除/ })).not.toBeInTheDocument()
    fireEvent.click(within(popover).getByRole('button', { name: /点击切换 AND \/ OR/ }))
    fireEvent.click(within(popover).getByRole('button', { name: '应用' }))
    await waitFor(() => {
      expect(within(filterSummary).getByRole('button', { name: /条件组 \(AND\)/ })).toBeInTheDocument()
    })
    // Preview filter row is label-free and borderless with no remove/add controls
    expect(filterSummary).not.toHaveTextContent('明细筛选')
    expect(filterSummary).not.toHaveTextContent('结果筛选')
    expect(within(filterSummary).queryByRole('button', { name: /移除/ })).not.toBeInTheDocument()

    // Changing a field inside an edit-only preview group leaves its value empty: Apply must be disabled so the condition is never silently pruned/deleted
    fireEvent.click(within(filterSummary).getByRole('button', { name: /条件组 \(AND\)/ }))
    const editOnlyPopover = await screen.findByLabelText('条件组 · 明细筛选')
    const applyBtn = within(editOnlyPopover).getByRole('button', { name: '应用' })
    expect(applyBtn).not.toBeDisabled()
    fireEvent.click(within(editOnlyPopover).getAllByRole('button', { name: '字段' })[0])
    fireEvent.click(await screen.findByRole('option', { name: 'sales' }))
    expect(applyBtn).toBeDisabled()
    expect(builder.build().whereFilter.conditions).toHaveLength(1)
    fireEvent.click(within(editOnlyPopover).getByRole('button', { name: '取消' }))
    expect((builder.build().whereFilter.conditions[0] as { conditions: unknown[] }).conditions).toHaveLength(2)
  })

  test('opens FilterMenu and ChartDirectory synchronously without layout-jumping Suspense fallbacks', async () => {
    const view = render(<ChartEditor initialDataset={sampleDataset} locale='zh-CN' theme='light' />)

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-chart-type', 'column')
    })

    const queryCard = view.container.querySelector('[data-workbench-card="query"]')!

    // Opening FilterMenu from filter shelf must never render inline "正在准备分析…" fallback inside the query card
    const addWhereBtn = screen.getByRole('button', { name: '向明细筛选添加字段' })
    fireEvent.click(addWhereBtn)
    expect(within(queryCard as HTMLElement).queryByText('正在准备分析…')).not.toBeInTheDocument()
    const filterDialog = screen.getByRole('dialog', { name: '向明细筛选添加字段' })
    expect(filterDialog).toBeInTheDocument()

    // Clicking the same filter "+" button again toggles the popover closed (even when pointerdown hits the anchor)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    fireEvent.pointerDown(addWhereBtn)
    fireEvent.click(addWhereBtn)
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '向明细筛选添加字段' })).not.toBeInTheDocument()
    })

    // Interacting outside closes FilterMenu cleanly
    fireEvent.click(addWhereBtn)
    expect(screen.getByRole('dialog', { name: '向明细筛选添加字段' })).toBeInTheDocument()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    fireEvent.pointerDown(screen.getByRole('button', { name: '收起字段面板' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '向明细筛选添加字段' })).not.toBeInTheDocument()
    })

    // Clicking the "{}" add-group button toggles its virtual-anchor popover open and closed
    const addGroupBtn = screen.getByRole('button', { name: '明细筛选 · 添加条件组' })
    fireEvent.click(addGroupBtn)
    expect(screen.getByRole('dialog', { name: '条件组 · 明细筛选' })).toBeInTheDocument()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    fireEvent.pointerDown(addGroupBtn)
    fireEvent.click(addGroupBtn)
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '条件组 · 明细筛选' })).not.toBeInTheDocument()
    })

    // Re-open FilterMenu and select a field -> transitions straight into FilterConditionMenu without fallback flicker
    fireEvent.click(addWhereBtn)
    fireEvent.click(
      within(screen.getByRole('dialog', { name: '向明细筛选添加字段' })).getByRole('option', { name: 'province' }),
    )
    expect(within(queryCard as HTMLElement).queryByText('正在准备分析…')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'province' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    // Opening ChartPicker renders ChartDirectory immediately without "加载中..." jump
    fireEvent.click(screen.getByRole('button', { name: '图表类型 · 柱状图' }))
    const chartDialog = screen.getByRole('dialog', { name: '图表类型' })
    expect(within(chartDialog).queryByText('加载中...')).not.toBeInTheDocument()
    expect(within(chartDialog).getByRole('option', { name: '柱状图' })).toBeInTheDocument()
    // Switching to pie and removing measures reveals ChannelHintBanner and lets users add a field directly
    fireEvent.click(within(chartDialog).getByRole('option', { name: '饼图' }))
    fireEvent.keyDown(chartDialog, { key: 'Escape' })
    const removeMeasure = screen.getByRole('button', { name: /移除.*sales/ })
    fireEvent.click(removeMeasure)
    const addFieldBtn = await screen.findByRole('button', { name: '添加字段' })
    fireEvent.click(addFieldBtn)
    fireEvent.click(await screen.findByRole('option', { name: 'profit' }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: '添加字段' })).not.toBeInTheDocument()
    })
  })
})
