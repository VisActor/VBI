import { describe, expect, rs, test } from '@rstest/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createVBI, type VBIHavingGroup, type VBIWhereGroup } from '@visactor/vbi'
import { useState } from 'react'

import {
  ChartEditor,
  FilterExpressionPreview,
  FilterGroupChip,
  FilterTreeDialog,
  FilterTreeEditor,
  appendClauseToGroup,
  containsClauseId,
  countLeafConditions,
  createDefaultCondition,
  createEmptyGroup,
  findGroupById,
  formatFilterGroupSummary,
  formatFilterTreeExpression,
  hasNestedGroup,
  isCompleteFilterCondition,
  isFilterTreeGroup,
  moveClauseInTree,
  pruneFilterTree,
  removeClauseFromTree,
  replaceGroupInTree,
  toggleGroupOp,
  unwrapGroupInTree,
  updateConditionInTree,
  type SourceField,
} from '../src'
import { createChartSession } from '../src/chart-editor/chartSession'
import { translate } from '../src/i18n'
import { initialConfig } from '../src/query/model'

rs.mock('../src/render/QueryCanvas', () => ({
  default: ({ seed }: any) => (
    <div
      data-testid='mock-query-canvas'
      data-chart-type={seed?.chartType}
      data-rows={Array.isArray(seed?.dataset) ? seed.dataset.length : 0}
    />
  ),
}))

const fields: SourceField[] = [
  { id: 'province', name: '大区', type: 'string' },
  { id: 'channel', name: '渠道', type: 'string' },
  { id: 'order_date', name: '下单日期', type: 'date' },
  { id: 'sales', name: '销售额', type: 'number', numericKind: 'decimal' },
]

const fieldsById = new Map(fields.map((field) => [field.id, field]))

const t = (key: string, params?: Record<string, string | number | boolean | null | undefined>) =>
  translate('zh-CN', key, params)

const sampleDataset = {
  columns: ['province', 'channel', 'sales', 'profit'],
  rows: [
    ['Beijing', 'Online', 1200, 320],
    ['Shanghai', 'Retail', 980, 210],
    ['Shenzhen', 'Direct', 640, 150],
  ],
}

describe('filter tree model utilities', () => {
  test('supports immutable nested tree queries, mutations, cycle-safe moves, pruning, and formatting', () => {
    const sub: VBIWhereGroup = {
      id: 'g_sub',
      op: 'or',
      conditions: [
        { id: 'c2', field: 'province', op: '=', value: '华东' },
        { id: 'c3', field: 'channel', op: '=', value: '线上' },
      ],
    }
    const root: VBIWhereGroup = {
      id: 'root',
      op: 'and',
      conditions: [{ id: 'c1', field: 'sales', op: '>', value: 100 }, sub],
    }

    expect(isFilterTreeGroup(root)).toBe(true)
    expect(isFilterTreeGroup(root.conditions[0])).toBe(false)
    expect(findGroupById(root, 'g_sub')?.id).toBe('g_sub')
    expect(findGroupById(root, 'missing')).toBeUndefined()
    expect(containsClauseId(root, 'c3')).toBe(true)
    expect(containsClauseId(root, 'nope')).toBe(false)
    expect(countLeafConditions(root)).toBe(3)
    expect(hasNestedGroup(root)).toBe(true)
    expect(hasNestedGroup(sub)).toBe(false)

    // Default creators
    expect(createDefaultCondition('whereFilter', [], () => 'id')).toBeUndefined()
    expect(createDefaultCondition('whereFilter', fields, (p) => `${p}_1`)).toEqual({
      id: 'wf_1',
      field: 'province',
      op: '=',
      value: '',
    })
    expect(createDefaultCondition('havingFilter', fields, (p) => `${p}_1`)).toEqual({
      id: 'hf_1',
      field: 'sales',
      aggregate: { func: 'sum' },
      op: '>',
      value: '',
    })
    expect(createEmptyGroup('or', [], (p) => `${p}_1`)).toEqual({ id: 'fg_1', op: 'or', conditions: [] })

    // Toggle logic op on root and nested group
    const toggledSub = toggleGroupOp(root, 'g_sub')
    expect(findGroupById(toggledSub, 'g_sub')?.op).toBe('and')
    expect(toggleGroupOp(root, 'root', 'and')).toBe(root)

    // Append, update, replace, remove, unwrap
    const appended = appendClauseToGroup(root, 'g_sub', {
      id: 'c4',
      field: 'province',
      op: '=',
      value: '华南',
    })
    expect(countLeafConditions(appended)).toBe(4)

    const updated = updateConditionInTree(appended, 'c4', {
      id: 'c4',
      field: 'province',
      op: '=',
      value: '华北',
    })
    const updatedSub = findGroupById(updated, 'g_sub')
    expect((updatedSub?.conditions[2] as { value?: unknown } | undefined)?.value).toBe('华北')

    const replaced = replaceGroupInTree(root, 'g_sub', { id: 'g_sub', op: 'and', conditions: [] })
    expect(findGroupById(replaced, 'g_sub')?.conditions).toHaveLength(0)

    const unwrapped = unwrapGroupInTree(root, 'g_sub')
    expect(unwrapped.conditions.map((c) => c.id)).toEqual(['c1', 'c2', 'c3'])
    expect(unwrapGroupInTree(root, 'root')).toBe(root)

    const removed = removeClauseFromTree(root, 'c2')
    expect(findGroupById(removed, 'g_sub')?.conditions.map((c) => c.id)).toEqual(['c3'])

    // Drag-and-drop moves (reorder before/after, move into group, and cycle guard)
    const movedInto = moveClauseInTree(root, 'c1', { kind: 'into', groupId: 'g_sub' })
    expect(movedInto.conditions.map((c) => c.id)).toEqual(['g_sub'])
    expect(findGroupById(movedInto, 'g_sub')?.conditions.map((c) => c.id)).toEqual(['c2', 'c3', 'c1'])

    const reordered = moveClauseInTree(root, 'c3', { kind: 'before', targetId: 'c1' })
    expect(reordered.conditions.map((c) => c.id)).toEqual(['c3', 'c1', 'g_sub'])

    const movedAfter = moveClauseInTree(root, 'c2', { kind: 'after', targetId: 'c1' })
    expect(movedAfter.conditions.map((c) => c.id)).toEqual(['c1', 'c2', 'g_sub'])

    // Cycle protection: cannot move a group into itself or its descendant
    expect(moveClauseInTree(root, 'g_sub', { kind: 'into', groupId: 'g_sub' })).toBe(root)
    expect(moveClauseInTree(root, 'g_sub', { kind: 'before', targetId: 'c2' })).toBe(root)
    expect(moveClauseInTree(root, 'root', { kind: 'into', groupId: 'g_sub' })).toBe(root)

    // Completeness & pruning
    expect(
      isCompleteFilterCondition({ id: 'x', field: 'province', op: '=', value: '' }, 'whereFilter', fieldsById),
    ).toBe(false)
    expect(isCompleteFilterCondition({ id: 'x', field: 'province', op: 'is null' }, 'whereFilter', fieldsById)).toBe(
      true,
    )
    expect(
      isCompleteFilterCondition({ id: 'x', field: 'unknown', op: '=', value: 'a' }, 'whereFilter', fieldsById),
    ).toBe(false)

    const dirty: VBIWhereGroup = {
      id: 'root',
      op: 'and',
      conditions: [
        { id: 'ok', field: 'province', op: '=', value: '华东' },
        { id: 'blank', field: 'province', op: '=', value: '' },
        {
          id: 'empty_sub',
          op: 'or',
          conditions: [{ id: 'blank2', field: 'channel', op: '=', value: '' }],
        },
      ],
    }
    const pruned = pruneFilterTree(dirty, 'whereFilter', fieldsById)
    expect(pruned.conditions.map((c) => c.id)).toEqual(['ok'])

    // Formatting & summaries
    expect(formatFilterTreeExpression(root, fieldsById, t)).toBe(
      '销售额 大于 100 AND (大区 等于 华东 OR 渠道 等于 线上)',
    )
    expect(
      formatFilterTreeExpression(
        {
          id: 'list_root',
          op: 'and',
          conditions: [{ id: 'l1', field: 'province', op: 'in', value: ['一级', '二级', '当日'] }],
        },
        fieldsById,
        t,
      ),
    ).toBe('大区 属于 ("一级", "二级", "当日")')
    expect(formatFilterGroupSummary(sub, fieldsById, t)).toBe('大区 等于 华东 · 渠道 等于 线上')
    expect(formatFilterGroupSummary(root, fieldsById, t)).toContain('3 个条件 · 含子组')
    expect(formatFilterGroupSummary({ id: 'empty', op: 'or', conditions: [] }, fieldsById, t)).toBe('空条件组')
    expect(
      formatFilterGroupSummary(
        {
          id: 'many',
          op: 'or',
          conditions: [
            { id: 'a', field: 'province', op: '=', value: 'A' },
            { id: 'b', field: 'province', op: '=', value: 'B' },
            { id: 'c', field: 'province', op: '=', value: 'C' },
          ],
        },
        fieldsById,
        t,
      ),
    ).toBe('3 个条件')

    // Structural sharing: editing one sub-group preserves exact identity of sibling sub-groups
    const sibling: VBIWhereGroup = {
      id: 'g_sibling',
      op: 'and',
      conditions: [{ id: 's1', field: 'sales', op: '>', value: 50 }],
    }
    const twoGroups: VBIWhereGroup = { id: 'root2', op: 'and', conditions: [sub, sibling] }
    const editedFirst = updateConditionInTree(twoGroups, 'c2', { id: 'c2', field: 'province', op: '=', value: '华西' })
    expect(editedFirst.conditions[0]).not.toBe(sub)
    expect(editedFirst.conditions[1]).toBe(sibling)

    // ChartSession structural sharing: editing whereFilter keeps dimensions, measures, havingFilter references identical
    const session = createChartSession(initialConfig(fields))
    const before = session.getSnapshot().config
    session.edit((current) => ({
      ...current,
      whereFilter: {
        ...current.whereFilter,
        conditions: [{ id: 'f_1', field: 'province', op: '=', value: '华东' }],
      },
    }))
    const after = session.getSnapshot().config
    expect(after.whereFilter).not.toBe(before.whereFilter)
    expect(after.dimensions).toBe(before.dimensions)
    expect(after.measures).toBe(before.measures)
    expect(after.calculations).toBe(before.calculations)
    expect(after.havingFilter).toBe(before.havingFilter)
    session.destroy()
  })
})

describe('standalone exported filter-tree components', () => {
  test('FilterTreeEditor supports toggling left AND/OR rail, adding/ungrouping nested groups, and drag-and-drop', () => {
    function Harness() {
      const [group, setGroup] = useState<VBIWhereGroup>({
        id: 'root',
        op: 'and',
        conditions: [
          { id: 'c1', field: 'province', op: '=', value: '华东' },
          {
            id: 'g1',
            op: 'or',
            conditions: [
              { id: 'c2', field: 'channel', op: '=', value: '线上' },
              { id: 'c3', field: 'sales', op: '>', value: 500 },
            ],
          },
        ],
      })
      return <FilterTreeEditor value={group} onChange={setGroup} fields={fields} draggable showExpression />
    }

    const view = render(<Harness />)
    const expr = view.container.querySelector('[data-slot="filter-tree-expression"]')!
    const exprToggle = view.container.querySelector<HTMLButtonElement>('[data-slot="filter-tree-expression-toggle"]')!
    // Logic preview starts collapsed by default and expands on click
    expect(expr).toHaveAttribute('data-state', 'closed')
    expect(exprToggle).toHaveAttribute('aria-expanded', 'false')
    expect(exprToggle).toHaveTextContent('3 个条件')
    fireEvent.click(exprToggle)
    expect(expr).toHaveAttribute('data-state', 'open')
    expect(exprToggle).toHaveAttribute('aria-expanded', 'true')
    expect(expr).toHaveTextContent('大区 等于 华东')
    expect(expr).toHaveTextContent('AND (')
    expect(expr).toHaveTextContent('渠道 等于 线上')
    expect(expr).toHaveTextContent('OR 销售额 大于 500')

    // Toggle root AND -> OR via left rail
    const logicButtons = view.container.querySelectorAll<HTMLButtonElement>('[data-slot="filter-logic-toggle"]')
    expect(logicButtons[0]).toHaveTextContent('AND')
    fireEvent.click(logicButtons[0])
    expect(logicButtons[0]).toHaveTextContent('OR')

    // Drag c1 into nested group g1
    const rowC1 = view.container.querySelector<HTMLElement>('[data-node-id="c1"]')!
    const groupG1 = view.container.querySelector<HTMLElement>('[data-group-id="g1"]')!
    const dataTransfer = {
      effectAllowed: 'move',
      store: {} as Record<string, string>,
      setData(type: string, val: string) {
        this.store[type] = val
      },
      getData(type: string) {
        return this.store[type] ?? ''
      },
    }
    fireEvent.dragStart(rowC1, { dataTransfer })
    fireEvent.dragOver(groupG1, { dataTransfer })
    fireEvent.drop(groupG1, { dataTransfer })
    fireEvent.dragEnd(rowC1)

    expect(view.container.querySelectorAll('[data-group-id="g1"] [data-slot="filter-condition-row"]')).toHaveLength(3)

    // Ungroup g1 back into root
    fireEvent.click(screen.getByRole('button', { name: '解散' }))
    expect(view.container.querySelector('[data-group-id="g1"]')).not.toBeInTheDocument()
    expect(view.container.querySelectorAll('[data-slot="filter-condition-row"]')).toHaveLength(3)

    // Add a new sub-group and edit its value
    const addSubGroupButtons = screen.getAllByRole('button', { name: '条件组' })
    fireEvent.click(addSubGroupButtons[0])
    const valueInputs = screen.getAllByLabelText('值')
    fireEvent.change(valueInputs[valueInputs.length - 1], { target: { value: '西南' } })
    expect(view.container.querySelector('[data-slot="filter-tree-expression"]')).toHaveTextContent('西南')

    // Tooltip variant formats nested tree with inverted contrast, no header box, and active-clause block highlight
    const nestedTree: VBIWhereGroup = {
      id: 'tip_root',
      op: 'and',
      conditions: [
        { id: 't1', field: 'province', op: 'in', value: ['华东', '华南'] },
        {
          id: 'tg1',
          op: 'or',
          conditions: [
            { id: 't2', field: 'channel', op: '=', value: '线上' },
            { id: 't3', field: 'sales', op: '>', value: 500 },
          ],
        },
        { id: 'tg_empty', op: 'or', conditions: [] },
      ],
    }
    const tooltipView = render(
      <FilterExpressionPreview
        variant='tooltip'
        fieldsById={fieldsById}
        value={nestedTree}
        highlightIds={new Set(['t2'])}
      />,
    )
    expect(tooltipView.container).toHaveTextContent('大区 属于 ("华东", "华南")')
    expect(tooltipView.container).toHaveTextContent('渠道 等于 线上')
    expect(tooltipView.container.querySelector('[data-clause-id="t2"]')).toHaveAttribute('data-highlighted', 'true')
    // Parent group containing a highlighted descendant must not be dimmed, while unrelated siblings are dimmed
    expect(tooltipView.container.querySelector('[data-clause-id="tg1"]')?.className).not.toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="t1"]')?.className).toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="t3"]')?.className).toContain('opacity-70')

    // Dimmed group must NOT compound opacity onto its nested children
    tooltipView.rerender(
      <FilterExpressionPreview
        variant='tooltip'
        fieldsById={fieldsById}
        value={nestedTree}
        highlightIds={new Set(['t1'])}
      />,
    )
    expect(tooltipView.container.querySelector('[data-clause-id="tg1"]')?.className).toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="t2"]')?.className).not.toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="t3"]')?.className).not.toContain('opacity-70')

    // Highlighting a nested group highlights the whole group block and keeps inner children undimmed
    tooltipView.rerender(
      <FilterExpressionPreview
        variant='panel'
        defaultOpen
        fieldsById={fieldsById}
        value={nestedTree}
        highlightIds={new Set(['tg1'])}
      />,
    )
    expect(tooltipView.container.querySelector('[data-clause-id="tg1"]')).toHaveAttribute('data-highlighted', 'true')
    expect(tooltipView.container.querySelector('[data-clause-id="t2"]')?.className).not.toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="tg_empty"]')?.className).toContain('opacity-70')

    // Dimmed prop softens all non-highlighted clauses cleanly without stacking onto nested descendants
    tooltipView.rerender(
      <FilterExpressionPreview variant='tooltip' fieldsById={fieldsById} value={nestedTree} dimmed />,
    )
    expect(tooltipView.container.querySelector('[data-clause-id="t1"]')?.className).toContain('opacity-70')
    expect(tooltipView.container.querySelector('[data-clause-id="t2"]')?.className).not.toContain('opacity-70')
  })

  test('FilterTreeDialog supports havingFilter aggregate editing, FieldPicker add, and apply with pruning', async () => {
    const onApply = rs.fn()
    const onOpenChange = rs.fn()
    const initial: VBIHavingGroup = {
      id: 'having',
      op: 'and',
      conditions: [{ id: 'h1', field: 'sales', aggregate: { func: 'sum' }, op: '>', value: 1000 }],
    }

    render(
      <FilterTreeDialog
        open
        onOpenChange={onOpenChange}
        value={initial}
        onApply={onApply}
        fields={fields}
        role='havingFilter'
      />,
    )

    expect(screen.getByText('编辑结果筛选')).toBeInTheDocument()
    expect(screen.getByLabelText('聚合方式')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '清空条件' })).not.toBeInTheDocument()
    // Even a single-condition group renders a visible logic bracket rail
    const dialog = screen.getByRole('dialog')
    const singleRail = dialog.querySelector('[data-slot="filter-logic-rail"]')
    expect(singleRail).toHaveAttribute('data-rail-mode', 'single')
    expect(singleRail?.querySelector('[data-slot="filter-logic-bracket"]')).toBeInTheDocument()

    // Click "+ 条件" -> opens unified searchable FieldPicker, pick a field -> adds incomplete row that Apply prunes
    fireEvent.click(screen.getByRole('button', { name: '条件' }))
    const fieldOption = await screen.findByRole('option', { name: '销售额' })
    fireEvent.click(fieldOption)
    fireEvent.click(screen.getByRole('button', { name: '应用' }))

    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply.mock.calls[0][0].conditions).toHaveLength(1)
    expect(onApply.mock.calls[0][0].conditions[0].id).toBe('h1')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  test('FilterGroupChip stages edits until Apply, discards on Cancel, avoids option refetch, and expands draft to dialog', async () => {
    const onChange = rs.fn()
    const onRemove = rs.fn()
    const onExpandToDialog = rs.fn()
    const searchFilterValues = rs.fn(async () => ['华东', '华南', '华北'])
    const group: VBIWhereGroup = {
      id: 'grp_1',
      op: 'or',
      conditions: [
        { id: 'w1', field: 'province', op: 'in', value: ['华东'] },
        { id: 'w2', field: 'channel', op: '=', value: '线上' },
      ],
    }

    render(
      <FilterGroupChip
        group={group}
        fields={fields}
        role='whereFilter'
        searchFilterValues={searchFilterValues}
        onChange={onChange}
        onRemove={onRemove}
        onExpandToDialog={onExpandToDialog}
      />,
    )

    const trigger = screen.getByRole('button', { name: /条件组 \(OR\)/ })
    expect(trigger).toHaveTextContent('大区 属于 "华东" · 渠道 等于 线上')

    fireEvent.click(trigger)
    const popover = await screen.findByLabelText('条件组 · 明细筛选')
    expect(popover).toBeInTheDocument()

    // Popover shows Cancel/Apply footer and text-only "完整编辑" without icon
    const expandBtn = within(popover).getByRole('button', { name: '完整编辑' })
    expect(expandBtn.querySelector('svg')).toBeNull()
    expect(within(popover).getByRole('button', { name: '应用' })).toBeInTheDocument()

    // Toggle OR -> AND inside popover: staged locally, does not commit yet
    const railToggle = within(popover).getByRole('button', { name: /点击切换 AND \/ OR/ })
    fireEvent.click(railToggle)
    expect(onChange).not.toHaveBeenCalled()

    // Adding an empty incomplete row via unified FieldPicker is also staged locally
    fireEvent.click(within(popover).getByRole('button', { name: '条件' }))
    fireEvent.click(await screen.findByRole('option', { name: '渠道' }))
    expect(onChange).not.toHaveBeenCalled()

    // Open FilterMultiSelect and pick another value: updates draft without refetching options or committing early
    fireEvent.click(within(popover).getByRole('button', { name: '筛选值' }))
    const southOption = await screen.findByRole('option', { name: '华南' })
    const lookupCallsBeforeSelect = searchFilterValues.mock.calls.length
    expect(lookupCallsBeforeSelect).toBe(1)
    fireEvent.click(southOption)
    expect(searchFilterValues.mock.calls.length).toBe(lookupCallsBeforeSelect)
    expect(onChange).not.toHaveBeenCalled()

    // Click "应用" -> commits pruned group (incomplete row removed) and closes popover
    fireEvent.click(within(popover).getByRole('button', { name: '应用' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].op).toBe('and')
    expect(onChange.mock.calls[0][0].conditions).toHaveLength(2)
    expect((onChange.mock.calls[0][0].conditions[0] as { value: unknown }).value).toEqual(['华东', '华南'])

    // Re-open, toggle logic, then click "取消" -> discards without calling onChange
    fireEvent.click(trigger)
    const reopened = await screen.findByLabelText('条件组 · 明细筛选')
    fireEvent.click(within(reopened).getByRole('button', { name: /点击切换 AND \/ OR/ }))
    fireEvent.click(within(reopened).getByRole('button', { name: '取消' }))
    expect(onChange).toHaveBeenCalledTimes(1)

    // Re-open, toggle logic, and click "完整编辑" -> carries uncommitted draft into dialog
    fireEvent.click(trigger)
    const reopened2 = await screen.findByLabelText('条件组 · 明细筛选')
    fireEvent.click(within(reopened2).getByRole('button', { name: /点击切换 AND \/ OR/ }))
    fireEvent.click(within(reopened2).getByRole('button', { name: '完整编辑' }))
    expect(onExpandToDialog).toHaveBeenCalledTimes(1)
    expect(onExpandToDialog.mock.calls[0][0].op).toBe('and')
  })
})

describe('ChartEditor nested filter groups integration', () => {
  test('supports adding a group via popover with Cancel/Apply, no anchor shift, and opening full tree dialog', async () => {
    render(<ChartEditor initialDataset={sampleDataset} locale='zh-CN' theme='light' />)

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-rows', '3')
    })

    // Add group button sits beside Add filter (icon-only), and Edit trigger sits on the far left of the filter shelf
    const whereShelf = screen.getByRole('region', { name: '明细筛选' })
    const addGroupBtn = screen.getByRole('button', { name: '明细筛选 · 添加条件组' })
    const editTreeBtn = screen.getByRole('button', { name: '编辑明细筛选' })
    expect(addGroupBtn).toHaveTextContent('')
    expect(editTreeBtn).toHaveTextContent('明细筛选')
    expect(editTreeBtn).toHaveAttribute('aria-haspopup', 'dialog')
    expect(whereShelf.firstElementChild?.contains(editTreeBtn)).toBe(true)

    // Clicking the leftmost edit button opens the animated FilterTreeDialog directly and closes cleanly
    fireEvent.click(editTreeBtn)
    const directDialog = await screen.findByRole('dialog')
    expect(directDialog).toHaveAttribute('data-slot', 'filter-tree-dialog')
    expect(directDialog).toHaveAttribute('data-state', 'open')
    expect(directDialog.className).not.toContain('animate-in')
    expect(directDialog.className).not.toContain('animate-out')
    expect(within(directDialog).getByText('编辑明细筛选')).toBeInTheDocument()
    fireEvent.click(within(directDialog).getByRole('button', { name: '取消' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // Click "{} 条件组" -> opens local popover directly anchored to the button with NO empty placeholder chip
    fireEvent.click(addGroupBtn)
    const popover = await screen.findByLabelText('条件组 · 明细筛选')
    expect(screen.queryByRole('button', { name: /空条件组/ })).not.toBeInTheDocument()
    const input = within(popover).getByLabelText('值')
    fireEvent.change(input, { target: { value: 'Beijing' } })

    // Draft does not mutate shelf or query before clicking Apply (prevents anchor shift)
    expect(screen.queryByRole('button', { name: /条件组 \(OR\)/ })).not.toBeInTheDocument()
    expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-rows', '3')

    // Click Apply -> real group capsule appears and VQuery updates to 1 matching row
    fireEvent.click(within(popover).getByRole('button', { name: '应用' }))
    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-rows', '1')
    })
    const groupTrigger = screen.getByRole('button', { name: /条件组 \(OR\)/ })
    expect(groupTrigger).toHaveTextContent('province 等于 Beijing')

    // Re-open group capsule and expand to full FilterTreeDialog
    fireEvent.click(groupTrigger)
    const reopenedPopover = await screen.findByLabelText('条件组 · 明细筛选')
    fireEvent.click(within(reopenedPopover).getByRole('button', { name: '完整编辑' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('编辑明细筛选')).toBeInTheDocument()

    // Add another condition inside the nested OR group via unified FieldPicker (province = Shanghai) and apply -> 2 rows
    const addCondButtons = within(dialog).getAllByRole('button', { name: '条件' })
    fireEvent.click(addCondButtons[0])
    fireEvent.click(await screen.findByRole('option', { name: 'province' }))
    const dialogInputs = within(dialog).getAllByLabelText('值')
    fireEvent.change(dialogInputs[dialogInputs.length - 1], { target: { value: 'Shanghai' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '应用' }))

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toHaveAttribute('data-rows', '2')
    })
  })

  test('renders pre-existing nested VBIWhereGroup from external VBIChartBuilder as a group capsule', async () => {
    const vbi = createVBI()
    vbi.connectors.register('nested-filter-connector', async () => ({
      discoverSchema: async () => [
        { name: 'region', type: 'string' },
        { name: 'channel', type: 'string' },
        { name: 'sales', type: 'number' },
      ],
      query: async () => ({ dataset: [{ region: 'East', sales: 500 }] }),
    }))
    const builder = vbi.chart.create(vbi.chart.createEmpty('nested-filter-connector'))
    builder.dimensions.add('region', (d) => d.setAlias('Region'))
    builder.measures.add('sales', (m) => m.setAlias('Sales'))
    builder.whereFilter.addGroup('or', (group) => {
      group.add('region', (f) => f.setOperator('=').setValue('East'))
      group.add('channel', (f) => f.setOperator('=').setValue('Online'))
    })

    render(<ChartEditor builder={builder} mode='edit' locale='zh-CN' theme='light' />)

    await waitFor(() => {
      expect(screen.getByTestId('mock-query-canvas')).toBeInTheDocument()
    })

    const groupTrigger = screen.getByRole('button', { name: /条件组 \(OR\)/ })
    expect(groupTrigger).toBeInTheDocument()
    expect(groupTrigger).toHaveTextContent('region 等于 East · channel 等于 Online')
  })

  test('FilterTreeDialog portals nested Popover/CommandList inside DialogContent with vbi-ce-scroll', async () => {
    const initial: VBIWhereGroup = {
      id: 'root',
      op: 'and',
      conditions: [{ id: 'c1', field: 'province', op: 'in', value: ['上海'] }],
    }
    const searchFilterValues = rs.fn(async () => ['上海', '云南', '内蒙古', '北京', '吉林', '四川', '广东'])
    const onApply = rs.fn()

    render(
      <FilterTreeDialog
        open
        onOpenChange={() => {}}
        value={initial}
        onApply={onApply}
        fields={fields}
        searchFilterValues={searchFilterValues}
      />,
    )

    const dialog = screen.getByRole('dialog')
    const dialogPortal = dialog.querySelector('[data-vbi-ce-dialog-portal]')
    expect(dialogPortal).not.toBeNull()
    expect(dialog.querySelector('.vbi-ce-scroll')).not.toBeNull()

    // Open FilterMultiSelect popover inside modal Dialog
    fireEvent.click(within(dialog).getByRole('button', { name: '筛选值' }))
    await waitFor(() => {
      expect(dialogPortal?.querySelector('[data-slot="popover-content"]')).not.toBeNull()
    })
    const commandList = dialogPortal?.querySelector('[data-slot="command-list"]')
    expect(commandList).not.toBeNull()
    expect(commandList?.className).toContain('vbi-ce-scroll')
    expect(await within(dialogPortal as HTMLElement).findByRole('option', { name: '广东' })).toBeInTheDocument()

    // Close multi-select and open FieldPicker inside modal Dialog
    fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' })
    fireEvent.click(within(dialog).getByRole('button', { name: '字段' }))
    await waitFor(() => {
      const pop = dialogPortal?.querySelector('[data-slot="popover-content"]')
      expect(pop).not.toBeNull()
      expect(within(pop as HTMLElement).getByRole('option', { name: '销售额' })).toBeInTheDocument()
    })
  })
})
