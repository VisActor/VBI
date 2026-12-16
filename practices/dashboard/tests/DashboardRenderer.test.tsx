import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createVBI } from '@visactor/vbi'
import { expect, rs, test } from '@rstest/core'
import type { VBIChartBuilder } from '@visactor/vbi'
import { Builder as VSeedBuilder } from '@visactor/vseed'
import {
  DashboardRenderer,
  DashboardToolbar,
  DashboardEditToggle,
  DashboardUndoButton,
  DashboardRedoButton,
  DashboardThemePicker,
  DashboardFullscreenButton,
  useDashboard,
} from '../src'
import { observerCount, resize } from './resize'
import { brandTokens } from './theme-fixture'

const standardProps = rs.hoisted(() => rs.fn())
rs.mock('@visactor/vbi-component', () => ({
  ChartEditor: (props: {
    builder: VBIChartBuilder
    mode: string
    locale: string
    theme: string
    chartTheme?: string
    hideLocale?: boolean
    hideTheme?: boolean
  }) => {
    standardProps(props)
    return (
      <div
        data-testid='standard'
        data-theme={props.theme}
        data-chart-theme={props.chartTheme}
        data-locale={props.locale}
        data-mode={props.mode}
      >
        {props.builder.getUUID()}
        {props.mode === 'edit' ? (
          <button onClick={() => props.builder.chartType.changeChartType('line')}>Change chart type</button>
        ) : null}
      </div>
    )
  },
}))

function createChartDashboard() {
  const vbi = createVBI()
  const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
  chart.chartType.changeChartType('bar')
  chart.dimensions.add('province', (dimension) => dimension.setAlias('省份'))
  chart.measures.add('sales', (measure) => measure.setAlias('销售额'))
  const builder = vbi.dashboard.create(vbi.dashboard.createEmpty())
  builder.chart.add((widget) =>
    widget
      .setChart(chart)
      .setTitle('销售图表')
      .setLayouts({ lg: { x: 0, y: 0, w: 8, h: 5 } }),
  )
  return { builder, chart }
}

test('renders dashboard metadata and follows independent insight updates', () => {
  const vbi = createVBI()
  const insight = vbi.insight.create({ content: '销售额领先' })
  const builder = vbi.dashboard.create({
    ...vbi.dashboard.createEmpty(),
    meta: { title: '销售仪表盘', description: '本月经营情况', theme: 'light-default' },
  })
  builder.insight.add((widget) => {
    widget
      .setInsightId(insight)
      .setTitle('关键洞察')
      .setLayouts({ lg: { x: 0, y: 0, w: 12, h: 3 } })
  })
  render(<DashboardRenderer builder={builder} />)
  expect(screen.getByRole('heading', { name: '销售仪表盘' })).toBeInTheDocument()
  expect(screen.getByText('本月经营情况')).toBeInTheDocument()
  expect(screen.getByText('销售额领先')).toBeInTheDocument()
  act(() => {
    insight.setContent('利润同步增长')
  })
  expect(screen.getByText('利润同步增长')).toBeInTheDocument()
})

test('uses container breakpoints, falls back to smaller layouts, and stacks on mobile', () => {
  const vbi = createVBI()
  const builder = vbi.dashboard.create(vbi.dashboard.createEmpty())
  builder.insight.add((widget) =>
    widget.setTitle('第一张卡片').setLayouts({
      lg: { x: 0, y: 0, w: 8, h: 5 },
      md: { x: 0, y: 0, w: 6, h: 3 },
    }),
  )
  builder.insight.add((widget) => widget.setTitle('第二张卡片').setLayouts({ lg: { x: 8, y: 0, w: 4, h: 5 } }))
  const view = render(<DashboardRenderer builder={builder} />)
  const grid = view.container.querySelector('[data-dashboard-grid]')!
  const cards = screen.getAllByRole('article')
  act(() => resize(grid, 1200))
  expect(grid).toHaveStyle({ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' })
  expect(cards[1]).toHaveStyle({ gridColumn: '9 / span 4', gridRow: '1 / span 5' })
  act(() => resize(grid, 768))
  expect(grid).toHaveStyle({ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' })
  expect(cards[1]).toHaveStyle({ gridColumn: '1 / span 6', gridRow: '4 / span 3' })
  act(() => resize(grid, 375))
  expect(grid).toHaveStyle({ gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' })
  expect(cards[1]).toHaveStyle({ gridColumn: '1 / span 1', gridRow: '4 / span 3' })
  act(() => resize(grid, 992))
  expect(cards[1]).toHaveStyle({ gridColumn: '9 / span 4' })
})

test('uses the DSL breakpoint boundaries and column counts including an explicit mobile layout', () => {
  const vbi = createVBI()
  const builder = vbi.dashboard.create({
    ...vbi.dashboard.createEmpty(),
    breakpoints: { xxl: 1600, xl: 1200, lg: 900, md: 768, sm: 480, xs: 0 },
  })
  builder.insight.add((widget) =>
    widget.setTitle('Responsive').setLayouts({
      xxl: { x: 0, y: 0, w: 12, h: 3 },
      xl: { x: 0, y: 0, w: 12, h: 3 },
      lg: { x: 0, y: 0, w: 12, h: 3 },
      md: { x: 0, y: 0, w: 6, h: 3 },
      sm: { x: 0, y: 0, w: 4, h: 3 },
      xs: { x: 0, y: 0, w: 2, h: 3 },
    }),
  )
  const view = render(<DashboardRenderer builder={builder} />)
  const grid = view.container.querySelector('[data-dashboard-grid]')!
  for (const [width, columns] of [
    [0, 2],
    [479, 2],
    [480, 4],
    [767, 4],
    [768, 6],
    [899, 6],
    [900, 12],
    [1200, 12],
    [1600, 12],
  ]) {
    act(() => resize(grid, width))
    expect(grid).toHaveStyle({ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` })
  }
})

test('follows widget add, layout update and removal, with a visible missing-resource state', () => {
  const vbi = createVBI()
  const builder = vbi.dashboard.create(vbi.dashboard.createEmpty())
  const view = render(<DashboardRenderer builder={builder} />)
  expect(screen.getByText('暂无仪表盘内容')).toBeInTheDocument()
  act(() =>
    builder.chart.add((widget) =>
      widget
        .setChart('missing')
        .setTitle('未绑定图表')
        .setLayouts({ lg: { x: 0, y: 0, w: 6, h: 4 } }),
    ),
  )
  expect(screen.getByText('未找到引用的资源')).toBeInTheDocument()
  const id = builder.chart.toJSON()[0].id
  act(() => resize(view.container.querySelector('[data-dashboard-grid]')!, 1200))
  act(() =>
    builder.chart.update(id, (widget) => widget.setTitle('更新图表').setLayouts({ lg: { x: 3, y: 2, w: 9, h: 5 } })),
  )
  expect(screen.getByRole('article', { name: '更新图表' })).toHaveStyle({
    gridColumn: '4 / span 9',
    gridRow: '3 / span 5',
  })
  act(() => builder.chart.remove(id))
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
  expect(screen.getByText('暂无仪表盘内容')).toBeInTheDocument()
})

test('keeps two dashboards isolated with external theme and locale', () => {
  const first = createChartDashboard()
  const secondVBI = createVBI()
  const second = secondVBI.dashboard.create({
    ...secondVBI.dashboard.createEmpty(),
    meta: { title: '第二个仪表盘', theme: 'dark-default' },
  })
  const view = render(
    <>
      <DashboardRenderer builder={first.builder} locale='en-US' />
      <DashboardRenderer builder={second} locale='ja-JP' theme='dark-default' />
    </>,
  )
  expect(screen.getByTestId('standard')).toBeInTheDocument()
  expect(view.container.querySelectorAll('section')[1]).toHaveAttribute('data-theme', 'dark-default')
  expect(screen.getByText('ダッシュボードにコンテンツがありません')).toBeInTheDocument()
  act(() => first.builder.chart.remove(first.builder.chart.toJSON()[0].id))
  expect(screen.getByText('No dashboard content yet')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '第二个仪表盘' })).toBeInTheDocument()
})

test('resolves the chart builder and passes it to Standard in view mode', () => {
  const first = createChartDashboard()
  const second = createChartDashboard()
  const original = first.chart.build()
  const count = observerCount()
  const view = render(<DashboardRenderer builder={first.builder} locale='en-US' theme='dark-default' />)
  expect(standardProps).toHaveBeenLastCalledWith(
    expect.objectContaining({
      builder: first.chart,
      mode: 'view',
      border: false,
      locale: 'en-US',
      theme: 'dark',
    }),
  )
  view.rerender(<DashboardRenderer builder={first.builder} locale='ja-JP' theme='light-default' />)
  expect(screen.getByTestId('standard')).toHaveAttribute('data-locale', 'ja-JP')
  expect(first.chart.build()).toEqual(original)
  view.rerender(<DashboardRenderer builder={second.builder} />)
  expect(standardProps).toHaveBeenLastCalledWith(expect.objectContaining({ builder: second.chart }))
  view.unmount()
  expect(observerCount()).toBe(count)
})

test('keeps preview read-only and opens the referenced chart in a fullscreen editor only when editing is enabled', async () => {
  const { builder, chart } = createChartDashboard()
  const original = builder.build()
  const view = render(<DashboardRenderer builder={builder} />)
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '撤销' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '重做' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '编辑图表：销售图表' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '进入全屏' })).toBeInTheDocument()

  view.rerender(<DashboardRenderer builder={builder} mode='edit' />)
  expect(screen.getByRole('switch', { name: '启用编辑' })).toBeChecked()
  fireEvent.click(screen.getByRole('button', { name: '编辑图表：销售图表' }))
  const editor = await screen.findByRole('dialog', { name: '编辑图表：销售图表' })
  expect(editor).toHaveClass('vbi-dashboard-chart-editor')
  expect(within(editor).getByTestId('standard')).toHaveAttribute('data-mode', 'edit')
  expect(standardProps).toHaveBeenCalledWith(
    expect.objectContaining({ builder: chart, hideLocale: true, hideTheme: true }),
  )
  fireEvent.click(within(editor).getByRole('button', { name: 'Change chart type' }))
  expect(chart.build().chartType).toBe('line')
  fireEvent.click(within(editor).getByRole('button', { name: '返回仪表盘' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  fireEvent.click(screen.getByRole('switch', { name: '启用编辑' }))
  expect(screen.queryByRole('button', { name: '编辑图表：销售图表' })).not.toBeInTheDocument()
  expect(screen.getByTestId('standard')).toHaveAttribute('data-mode', 'view')
  expect(builder.build()).toEqual(original)
})

test('applies external locale and theme to the toolbar, previews and open editor without changing DSL', async () => {
  const { builder, chart } = createChartDashboard()
  const before = { chart: chart.build(), dashboard: builder.build() }
  const view = render(<DashboardRenderer builder={builder} mode='edit' />)
  fireEvent.click(screen.getByRole('button', { name: '编辑图表：销售图表' }))
  await screen.findByRole('dialog')
  view.rerender(<DashboardRenderer builder={builder} mode='edit' locale='en-US' theme='dark-default' />)
  expect(screen.getByRole('dialog', { name: 'Edit chart: 销售图表' })).toBeInTheDocument()
  for (const standard of screen.getAllByTestId('standard')) {
    expect(standard).toHaveAttribute('data-theme', 'dark')
    expect(standard).toHaveAttribute('data-locale', 'en-US')
  }
  expect(screen.getByRole('button', { name: 'Back to dashboard' })).toBeInTheDocument()
  expect(chart.build()).toEqual(before.chart)
  expect(builder.build()).toEqual(before.dashboard)
})

test('closes the editor when its widget is removed, the builder is replaced or mode becomes view', async () => {
  const first = createChartDashboard()
  const second = createChartDashboard()
  const view = render(<DashboardRenderer builder={first.builder} mode='edit' />)
  const open = async () => {
    fireEvent.click(screen.getByRole('button', { name: '编辑图表：销售图表' }))
    await screen.findByRole('dialog')
  }
  await open()
  act(() => first.builder.chart.remove(first.builder.chart.toJSON()[0].id))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  view.rerender(<DashboardRenderer builder={second.builder} mode='edit' />)
  await open()
  view.rerender(<DashboardRenderer builder={first.builder} mode='edit' />)
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  view.rerender(<DashboardRenderer builder={second.builder} mode='edit' />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await open()
  view.rerender(<DashboardRenderer builder={second.builder} mode='view' />)
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

test('isolates edit switches and does not offer editing for unresolved resources', () => {
  const first = createChartDashboard()
  const second = createChartDashboard()
  second.builder.chart.add((widget) =>
    widget
      .setChart('missing')
      .setTitle('Missing')
      .setLayouts({ lg: { x: 0, y: 6, w: 6, h: 4 } }),
  )
  render(
    <>
      <DashboardRenderer builder={first.builder} mode='edit' />
      <DashboardRenderer builder={second.builder} mode='edit' />
    </>,
  )
  fireEvent.click(screen.getAllByRole('switch')[0])
  expect(screen.getAllByRole('button', { name: '编辑图表：销售图表' })).toHaveLength(1)
  expect(screen.queryByRole('button', { name: '编辑图表：Missing' })).not.toBeInTheDocument()
})

test('uses the saved theme unless the host explicitly overrides it', () => {
  const vbi = createVBI()
  const builder = vbi.dashboard.create({
    ...vbi.dashboard.createEmpty(),
    meta: { title: 'Theme', theme: 'dark-default' },
  })
  const view = render(<DashboardRenderer builder={builder} />)
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'dark-default')
  view.rerender(<DashboardRenderer builder={builder} theme='light-default' />)
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'light-default')
  expect(builder.build().meta.theme).toBe('dark-default')
  view.rerender(<DashboardRenderer builder={builder} />)
  act(() => builder.theme.setTheme('light-default'))
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'light-default')
})

test('composes built-in and custom toolbar controls with shared editing and theme state', () => {
  const { builder } = createChartDashboard()
  function DarkThemeAction() {
    const { editing, onThemeChange } = useDashboard()
    return (
      <button disabled={!editing} onClick={() => onThemeChange?.('dark-default')}>
        切换深色
      </button>
    )
  }
  const toolbar = (
    <DashboardToolbar>
      <DashboardEditToggle />
      <DashboardUndoButton />
      <DashboardRedoButton />
      <DarkThemeAction />
      <DashboardThemePicker />
    </DashboardToolbar>
  )
  const view = render(<DashboardRenderer builder={builder} mode='edit' toolbar={toolbar} />)
  const controls = within(screen.getByRole('group', { name: '仪表盘工具栏' }))
  expect(screen.queryByRole('button', { name: '进入全屏' })).not.toBeInTheDocument()
  fireEvent.click(controls.getByRole('button', { name: '切换深色' }))
  expect(builder.theme.getTheme()).toBe('dark-default')
  expect(screen.getByTestId('standard')).toHaveAttribute('data-chart-theme', 'dark')
  fireEvent.click(controls.getByRole('button', { name: '撤销' }))
  expect(builder.theme.getTheme()).toBe('light-default')
  fireEvent.click(controls.getByRole('switch', { name: '启用编辑' }))
  expect(controls.getByRole('button', { name: '撤销' })).toBeDisabled()
  expect(controls.getByRole('button', { name: '重做' })).toBeDisabled()
  fireEvent.click(controls.getByRole('button', { name: '重做' }))
  expect(builder.theme.getTheme()).toBe('light-default')
  expect(controls.getByRole('button', { name: '切换深色' })).toBeDisabled()
  expect(controls.getByRole('combobox')).toBeDisabled()
  expect(screen.queryByRole('button', { name: '编辑图表：销售图表' })).not.toBeInTheDocument()
  fireEvent.click(controls.getByRole('switch', { name: '启用编辑' }))
  expect(controls.getByRole('button', { name: '撤销' })).toBeEnabled()
  expect(controls.getByRole('button', { name: '重做' })).toBeEnabled()
  fireEvent.click(controls.getByRole('button', { name: '重做' }))
  expect(builder.theme.getTheme()).toBe('dark-default')
  expect(screen.getByRole('button', { name: '编辑图表：销售图表' })).toBeInTheDocument()

  view.rerender(<DashboardRenderer builder={builder} mode='view' toolbar={toolbar} />)
  expect(controls.queryByRole('switch')).not.toBeInTheDocument()
  expect(controls.queryByRole('combobox')).not.toBeInTheDocument()
  expect(controls.queryByRole('button', { name: '撤销' })).not.toBeInTheDocument()
  expect(controls.queryByRole('button', { name: '重做' })).not.toBeInTheDocument()
  expect(controls.getByRole('button', { name: '切换深色' })).toBeDisabled()
  view.rerender(<DashboardRenderer builder={builder} toolbar={null} />)
  expect(screen.queryByRole('group', { name: '仪表盘工具栏' })).not.toBeInTheDocument()
  expect(screen.getByRole('article', { name: '销售图表' })).toBeInTheDocument()
})

test('undoes and redoes a dashboard transaction atomically and invalidates redo on a new edit', async () => {
  const vbi = createVBI()
  const builder = vbi.dashboard.create(vbi.dashboard.createEmpty())
  const view = render(<DashboardRenderer builder={builder} mode='edit' locale='en-US' />)
  const undo = screen.getByRole('button', { name: 'Undo' })
  const redo = screen.getByRole('button', { name: 'Redo' })
  expect(undo).toBeDisabled()
  expect(redo).toBeDisabled()
  act(() =>
    builder.transact(() => {
      builder.theme.setTheme('dark-default')
      builder.insight.add((widget) => widget.setTitle('Local insight').setLayouts({ lg: { x: 0, y: 0, w: 6, h: 3 } }))
    }),
  )
  const edited = builder.build()
  expect(undo).toBeEnabled()
  expect(redo).toBeDisabled()
  fireEvent.mouseEnter(undo)
  expect(view.container.querySelector('section')).toContainElement(await screen.findByRole('tooltip', { name: 'Undo' }))
  fireEvent.mouseLeave(undo)
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument())
  fireEvent.click(undo)
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'light-default')
  expect(undo).toBeDisabled()
  expect(redo).toBeEnabled()
  fireEvent.click(redo)
  expect(screen.getByRole('article', { name: 'Local insight' })).toBeInTheDocument()
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'dark-default')
  expect(builder.build()).toEqual(edited)
  expect(undo).toBeEnabled()
  expect(redo).toBeDisabled()
  fireEvent.click(undo)
  act(() =>
    builder.insight.add((widget) => widget.setTitle('New insight').setLayouts({ lg: { x: 0, y: 0, w: 6, h: 3 } })),
  )
  expect(redo).toBeDisabled()
  fireEvent.click(redo)
  expect(screen.queryByRole('article', { name: 'Local insight' })).not.toBeInTheDocument()
  expect(screen.getByRole('article', { name: 'New insight' })).toBeInTheDocument()
})

test('follows external history operations and selective clearing without document updates', () => {
  const { builder } = createChartDashboard()
  render(<DashboardRenderer builder={builder} mode='edit' />)
  const undo = screen.getByRole('button', { name: '撤销' })
  const redo = screen.getByRole('button', { name: '重做' })
  act(() => builder.theme.setTheme('dark-default'))
  act(() => builder.undoManager.undo())
  expect(undo).toBeEnabled()
  expect(redo).toBeEnabled()
  const onDocumentUpdate = rs.fn()
  builder.doc.on('update', onDocumentUpdate)
  act(() => builder.undoManager.clear(true, false))
  expect(undo).toBeDisabled()
  expect(redo).toBeEnabled()
  act(() => builder.undoManager.clear(false, true))
  expect(redo).toBeDisabled()
  expect(onDocumentUpdate).not.toHaveBeenCalled()
  builder.doc.off('update', onDocumentUpdate)
  act(() => builder.theme.setTheme('dark-default'))
  expect(undo).toBeEnabled()
  act(() => builder.undoManager.clear())
  expect(undo).toBeDisabled()
})

test('switches history subscriptions with the builder and releases them when controls unmount', () => {
  const first = createChartDashboard().builder
  const vbi = createVBI()
  const second = vbi.dashboard.create(vbi.dashboard.createEmpty())
  function trackSubscriptions(manager: typeof first.undoManager) {
    const observe = manager.observe.bind(manager)
    const cleanups: ReturnType<typeof rs.fn>[] = []
    rs.spyOn(manager, 'observe').mockImplementation((notify) => {
      const cleanup = rs.fn(observe(notify))
      cleanups.push(cleanup)
      return cleanup
    })
    return cleanups
  }
  const firstCleanups = trackSubscriptions(first.undoManager)
  const secondCleanups = trackSubscriptions(second.undoManager)
  const view = render(<DashboardRenderer builder={first} mode='edit' />)
  expect(firstCleanups).toHaveLength(2)
  expect(screen.getByRole('button', { name: '撤销' })).toBeEnabled()
  view.rerender(<DashboardRenderer builder={second} mode='edit' />)
  for (const cleanup of firstCleanups) expect(cleanup).toHaveBeenCalledTimes(1)
  expect(secondCleanups).toHaveLength(2)
  expect(screen.getByRole('button', { name: '撤销' })).toBeDisabled()
  act(() => first.theme.setTheme('dark-default'))
  expect(screen.getByRole('button', { name: '撤销' })).toBeDisabled()
  act(() => second.theme.setTheme('dark-default'))
  fireEvent.click(screen.getByRole('button', { name: '撤销' }))
  expect(first.theme.getTheme()).toBe('dark-default')
  expect(second.theme.getTheme()).toBe('light-default')
  view.rerender(<DashboardRenderer builder={second} mode='edit' toolbar={null} />)
  for (const cleanup of secondCleanups) expect(cleanup).toHaveBeenCalledTimes(1)
  expect(view.container.querySelector('section')).toBeInTheDocument()
  view.unmount()
  for (const cleanup of secondCleanups) expect(cleanup).toHaveBeenCalledTimes(1)
})

test('keeps referenced chart edits outside the dashboard toolbar history', () => {
  const { builder, chart } = createChartDashboard()
  builder.undoManager.clear()
  render(<DashboardRenderer builder={builder} mode='edit' />)
  act(() => chart.chartType.changeChartType('line'))
  expect(screen.getByRole('button', { name: '撤销' })).toBeDisabled()
  expect(screen.getByRole('button', { name: '重做' })).toBeDisabled()
  act(() => builder.theme.setTheme('dark-default'))
  fireEvent.click(screen.getByRole('button', { name: '撤销' }))
  expect(builder.theme.getTheme()).toBe('light-default')
  expect(chart.build().chartType).toBe('line')
})

test('cleans up fullscreen when its control is removed while keeping the dashboard mounted', async () => {
  const { builder } = createChartDashboard()
  const view = render(<DashboardRenderer builder={builder} toolbar={<DashboardFullscreenButton />} />)
  const root = view.container.querySelector('section')!
  const setFullscreen = (element: Element | null) => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element })
    document.dispatchEvent(new Event('fullscreenchange'))
  }
  root.requestFullscreen = rs.fn().mockImplementation(async () => setFullscreen(root))
  const exit = rs.fn().mockImplementation(async () => setFullscreen(null))
  document.exitFullscreen = exit
  try {
    fireEvent.mouseEnter(screen.getByRole('button', { name: '进入全屏' }))
    expect(root).toContainElement(await screen.findByRole('tooltip', { name: '进入全屏' }))
    fireEvent.mouseLeave(screen.getByRole('button', { name: '进入全屏' }))
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument())
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '进入全屏' })))
    expect(await screen.findByRole('button', { name: '退出全屏' })).toBeInTheDocument()
    view.rerender(<DashboardRenderer builder={builder} toolbar={null} />)
    expect(exit).toHaveBeenCalledTimes(1)
    expect(view.container.querySelector('section')).toBe(root)
    expect(screen.getByRole('article', { name: '销售图表' })).toBeInTheDocument()
  } finally {
    view.unmount()
    Reflect.deleteProperty(document, 'fullscreenElement')
    delete (document as Partial<Document>).exitFullscreen
  }
})

test('selects a preset from the toolbar, persists it and supports undo without changing the chart', async () => {
  const { builder, chart } = createChartDashboard()
  const original = chart.build()
  const view = render(<DashboardRenderer builder={builder} mode='edit' />)
  const root = view.container.querySelector('section')!
  fireEvent.mouseDown(screen.getByRole('combobox', { name: '仪表盘主题' }))
  const option = await screen.findByRole('option', { name: '火山蓝' })
  expect(screen.getByText('浅色')).toBeInTheDocument()
  expect(screen.getByText('深色')).toBeInTheDocument()
  expect(screen.getAllByRole('option')).toHaveLength(20)
  expect(option.textContent).toBe('')
  expect(option.querySelector('.vbi-dashboard-theme-dot')).toHaveStyle({ background: '#006EFF' })
  // The popup stays inside the dashboard so it also works in browser fullscreen.
  expect(root).toContainElement(option)
  const palette = option.querySelector('.vbi-dashboard-theme-option')!
  fireEvent.mouseEnter(palette)
  const optionTooltip = await screen.findByRole('tooltip', { name: '火山蓝' })
  expect(root).toContainElement(optionTooltip)
  fireEvent.mouseLeave(palette)
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument())
  fireEvent.click(option)
  expect(builder.theme.getTheme()).toBe('dark-volcano-blue')
  expect(root).toHaveAttribute('data-theme', 'dark-volcano-blue')
  expect(root.querySelector('.vbi-dashboard-theme-select')).not.toHaveTextContent('火山蓝')
  expect(root.querySelector('.vbi-dashboard-theme-select .vbi-dashboard-theme-dot')).toHaveStyle({
    background: '#006EFF',
  })
  expect(root).toHaveStyle({ background: '#0c0929' })
  expect(screen.getByTestId('standard')).toHaveAttribute('data-chart-theme', builder.theme.resolveTheme().chartTheme)
  expect(chart.build()).toEqual(original)
  const currentColor = root.querySelector('.vbi-dashboard-theme-select .vbi-dashboard-theme-dot')!
  fireEvent.mouseEnter(currentColor)
  expect(await screen.findByRole('tooltip', { name: '火山蓝' })).toBeInTheDocument()
  fireEvent.mouseLeave(currentColor)
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument())
  fireEvent.click(screen.getByRole('button', { name: '撤销' }))
  expect(root).toHaveAttribute('data-theme', 'light-default')
  fireEvent.click(screen.getByRole('button', { name: '重做' }))
  expect(root).toHaveAttribute('data-theme', 'dark-volcano-blue')
  fireEvent.click(screen.getByRole('switch', { name: '启用编辑' }))
  expect(screen.getByRole('combobox', { name: '仪表盘主题' })).toBeDisabled()
  view.rerender(<DashboardRenderer builder={builder} mode='view' />)
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})

test('offers registered themes and delegates controlled selections to the host without changing the DSL', async () => {
  const { builder } = createChartDashboard()
  builder.theme.registerTheme('test-toolbar-brand', { label: 'Custom brand', tokens: brandTokens })
  const original = builder.build()
  const onThemeChange = rs.fn()
  const view = render(<DashboardRenderer builder={builder} mode='edit' theme='dark-default' locale='en-US' />)
  expect(screen.getByRole('combobox', { name: 'Dashboard theme' })).toBeDisabled()
  view.rerender(
    <DashboardRenderer
      builder={builder}
      mode='edit'
      theme='dark-default'
      locale='en-US'
      onThemeChange={onThemeChange}
    />,
  )
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Dashboard theme' }))
  fireEvent.click(await screen.findByRole('option', { name: 'Custom brand' }))
  expect(onThemeChange).toHaveBeenCalledWith('test-toolbar-brand')
  expect(builder.build()).toEqual(original)
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'dark-default')
  view.rerender(
    <DashboardRenderer
      builder={builder}
      mode='edit'
      theme='test-toolbar-brand'
      locale='en-US'
      onThemeChange={onThemeChange}
    />,
  )
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'test-toolbar-brand')
})

test('applies a brand theme to cards, previews and the open editor without changing the chart', async () => {
  const { builder, chart } = createChartDashboard()
  builder.theme.registerTheme('test-dashboard-brand', {
    tokens: brandTokens,
    dashboard: { widgetBorderRadius: 12, gap: 20, padding: 24, toolbarBackground: '#17372b' },
  })
  builder.theme.setTheme('test-dashboard-brand')
  const original = chart.build()
  const view = render(<DashboardRenderer builder={builder} mode='edit' />)
  expect(view.container.querySelector('section')).toHaveAttribute('data-theme', 'test-dashboard-brand')
  expect(view.container.querySelector('section')).toHaveStyle({
    background: '#091a14',
    color: '#edfdf5',
    padding: '24px',
    fontFamily: 'Georgia, serif',
  })
  expect(screen.getByRole('article')).toHaveStyle({
    background: '#102b22',
    borderColor: '#315448',
    borderRadius: '12px',
  })
  expect(screen.getByRole('group', { name: '仪表盘工具栏' })).toHaveStyle({ background: '#17372b' })
  expect(view.container.querySelector('[data-dashboard-grid]')).toHaveStyle({ gap: '20px' })
  fireEvent.click(screen.getByRole('button', { name: '编辑图表：销售图表' }))
  await screen.findByRole('dialog')
  for (const standard of screen.getAllByTestId('standard')) {
    expect(standard).toHaveAttribute('data-chart-theme', builder.theme.resolveTheme().chartTheme)
    expect(standard).toHaveAttribute('data-theme', 'dark')
  }
  expect(standardProps).toHaveBeenCalledWith(
    expect.objectContaining({
      themeToken: expect.objectContaining({
        colorPrimary: '#22c55e',
        colorText: '#edfdf5',
        fontFamily: 'Georgia, serif',
      }),
    }),
  )
  act(() => builder.theme.setTheme('light-default'))
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  for (const standard of screen.getAllByTestId('standard')) {
    expect(standard).toHaveAttribute('data-chart-theme', 'light')
  }
  expect(chart.build()).toEqual(original)
})

test('renders Builder-defined themes without registration and isolates matching names across dashboards', () => {
  const first = createChartDashboard()
  const second = createChartDashboard()
  first.builder.theme.setTheme('local-brand', { label: 'Local emerald', tokens: brandTokens })
  second.builder.theme.setTheme('local-brand', {
    label: 'Local blue',
    tokens: { ...brandTokens, colorScheme: ['#0088ff', '#ffffff'], surfaceBackgroundColor: '#001122' },
  })
  const original = first.chart.build()
  const view = render(
    <>
      <DashboardRenderer builder={first.builder} mode='edit' />
      <DashboardRenderer builder={second.builder} mode='edit' />
    </>,
  )
  const [firstRoot, secondRoot] = view.container.querySelectorAll('section')
  expect(firstRoot).toHaveStyle({ background: brandTokens.surfaceBackgroundColor })
  expect(secondRoot).toHaveStyle({ background: '#001122' })
  const firstChartTheme = within(firstRoot).getByTestId('standard').getAttribute('data-chart-theme')!
  const secondChartTheme = within(secondRoot).getByTestId('standard').getAttribute('data-chart-theme')!
  expect(firstChartTheme).not.toBe(secondChartTheme)
  expect(VSeedBuilder.getTheme(firstChartTheme).config?.column?.color?.colorScheme).toEqual(brandTokens.colorScheme)
  expect(VSeedBuilder.getTheme(secondChartTheme).config?.column?.color?.colorScheme).toEqual(['#0088ff', '#ffffff'])
  fireEvent.mouseDown(within(firstRoot).getByRole('combobox'))
  expect(within(firstRoot).getByRole('option', { name: 'Local emerald' })).toBeInTheDocument()
  expect(within(firstRoot).queryByRole('option', { name: 'Local blue' })).not.toBeInTheDocument()
  fireEvent.click(within(firstRoot).getByRole('option', { name: '默认深色' }))
  fireEvent.mouseDown(within(firstRoot).getByRole('combobox'))
  fireEvent.click(within(firstRoot).getByRole('option', { name: 'Local emerald' }))
  expect(firstRoot).toHaveAttribute('data-theme', 'local-brand')
  expect(firstRoot).toHaveStyle({ background: brandTokens.surfaceBackgroundColor })
  act(() => first.builder.theme.registerTheme('local-brand', { tokens: { ...brandTokens, textPrimary: '#ffff00' } }))
  expect(firstRoot).toHaveStyle({ color: '#ffff00' })
  expect(secondRoot).toHaveStyle({ color: brandTokens.textPrimary })
  expect(first.chart.build()).toEqual(original)
})

test('isolates themes for dashboards sharing a chart and falls back consistently for unknown names', () => {
  const vbi = createVBI()
  const chart = vbi.chart.create(vbi.chart.createEmpty('demo'))
  const first = vbi.dashboard.create(vbi.dashboard.createEmpty())
  const second = vbi.dashboard.create(vbi.dashboard.createEmpty())
  for (const builder of [first, second]) {
    builder.chart.add((widget) => widget.setChart(chart).setLayouts({ lg: { x: 0, y: 0, w: 12, h: 5 } }))
  }
  first.theme.setTheme('dark-default')
  second.theme.setTheme('unknown-brand')
  const original = chart.build()
  const view = render(
    <>
      <DashboardRenderer builder={first} />
      <DashboardRenderer builder={second} />
    </>,
  )
  const [firstRoot, secondRoot] = view.container.querySelectorAll('section')
  expect(firstRoot).toHaveAttribute('data-theme', 'dark-default')
  expect(secondRoot).toHaveAttribute('data-theme', 'light-default')
  expect(within(firstRoot).getByTestId('standard')).toHaveAttribute('data-chart-theme', 'dark')
  expect(within(secondRoot).getByTestId('standard')).toHaveAttribute('data-chart-theme', 'light')
  act(() => first.theme.setTheme('light-default'))
  expect(second.theme.getTheme()).toBe('unknown-brand')
  expect(chart.build()).toEqual(original)
})

test('handles fullscreen failure, retry, browser exit and unmount without affecting another dashboard', async () => {
  const first = createChartDashboard()
  const second = createChartDashboard()
  const setFullscreen = (element: Element | null) => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element })
    document.dispatchEvent(new Event('fullscreenchange'))
  }
  const view = render(
    <>
      <DashboardRenderer builder={first.builder} />
      <DashboardRenderer builder={second.builder} />
    </>,
  )
  const [root, other] = view.container.querySelectorAll('section')
  root.requestFullscreen = rs
    .fn()
    .mockRejectedValueOnce(new Error('denied'))
    .mockImplementation(async () => setFullscreen(root))
  other.requestFullscreen = rs.fn().mockImplementation(async () => setFullscreen(other))
  const exit = rs.fn().mockImplementation(async () => setFullscreen(null))
  document.exitFullscreen = exit
  try {
    await act(async () => fireEvent.click(within(root).getByRole('button', { name: '进入全屏' })))
    expect(await screen.findByRole('alert')).toHaveTextContent('无法切换全屏，请重试')
    await act(async () => fireEvent.click(within(root).getByRole('button', { name: '进入全屏' })))
    await within(root).findByRole('button', { name: '退出全屏' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(within(other).getByRole('button', { name: '进入全屏' })).toBeInTheDocument()
    act(() => setFullscreen(null))
    expect(within(root).getByRole('button', { name: '进入全屏' })).toBeInTheDocument()
    await act(async () => fireEvent.click(within(other).getByRole('button', { name: '进入全屏' })))
    await within(other).findByRole('button', { name: '退出全屏' })
    await act(async () => fireEvent.click(within(other).getByRole('button', { name: '退出全屏' })))
    await waitFor(() => expect(exit).toHaveBeenCalledTimes(1))
    await act(async () => fireEvent.click(within(root).getByRole('button', { name: '进入全屏' })))
    await within(root).findByRole('button', { name: '退出全屏' })
    view.unmount()
    expect(exit).toHaveBeenCalledTimes(2)
  } finally {
    view.unmount()
    Reflect.deleteProperty(document, 'fullscreenElement')
    delete (document as Partial<Document>).exitFullscreen
  }
})

test('releases a fullscreen request that finishes after the dashboard unmounts', async () => {
  const { builder } = createChartDashboard()
  const view = render(<DashboardRenderer builder={builder} />)
  const root = view.container.querySelector('section')!
  let complete: () => void = () => {}
  root.requestFullscreen = () =>
    new Promise<void>((resolve) => {
      complete = resolve
    })
  const exit = rs.fn().mockResolvedValue(undefined)
  document.exitFullscreen = exit
  try {
    fireEvent.click(screen.getByRole('button', { name: '进入全屏' }))
    view.unmount()
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: root })
    await act(async () => complete())
    expect(exit).toHaveBeenCalledTimes(1)
  } finally {
    view.unmount()
    Reflect.deleteProperty(document, 'fullscreenElement')
    delete (document as Partial<Document>).exitFullscreen
  }
})

test('selects all eight reference palettes and applies their surfaces without changing the chart', async () => {
  const { builder, chart } = createChartDashboard()
  const original = chart.build()
  const view = render(<DashboardRenderer builder={builder} mode='edit' />)
  const root = view.container.querySelector('section')!
  for (const [name, label, color, surface, background] of [
    ['light-misty-rose', '雾玫粉', '#D8B4B6', '#F7F2EE', '#EFE5E5'],
    ['light-sea-salt-blue', '海盐蓝', '#AFCBDA', '#F5F7F6', '#E6EEF2'],
    ['light-forest-mist', '森雾青', '#7FA69A', '#F7F4EC', '#E6DCC8'],
    ['light-lavender', '薰衣紫', '#B9AFD8', '#F2EEEA', '#E8E3EE'],
    ['light-apricot-orange', '杏桃橘', '#F0C4A8', '#F6E2DB', '#EAD8C4'],
    ['light-bamboo-moon', '竹月青', '#89A8A0', '#F1EFE7', '#E2E8DF'],
    ['light-clear-sky-blue', '晴空蓝', '#A8C7E8', '#F8F7F1', '#E8EFF6'],
    ['light-cedar-rose', '雪松玫瑰', '#E8D0D8', '#EDF0F4', '#E7E7EF'],
  ]) {
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '仪表盘主题' }))
    const option = await screen.findByRole('option', { name: label })
    expect(option.querySelector('.vbi-dashboard-theme-dot')).toHaveStyle({ background: color })
    fireEvent.click(option)
    expect(builder.build().meta.theme).toBe(name)
    expect(root).toHaveAttribute('data-theme', name)
    expect(root).toHaveStyle({ background })
    expect(screen.getByRole('article')).toHaveStyle({ background: surface })
    expect(screen.getByTestId('standard')).toHaveAttribute('data-chart-theme', builder.theme.resolveTheme().chartTheme)
  }
  expect(chart.build()).toEqual(original)
})
