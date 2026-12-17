import { describe, expect, rs, test } from '@rstest/core'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../src/components/ui/dropdown-menu'
import { I18nProvider } from '../src/i18n'
import type { QueryConfig, SourceField } from '../src/query/model'
import { BindingOptions } from '../src/visual-query/BindingOptions'
import type { Measure } from '../src/visual-query/model'

function dispatchPointer(
  target: Element,
  type: 'pointerover' | 'pointerout' | 'pointermove' | 'pointerdown',
  init: { pointerType?: string; clientX?: number; clientY?: number } = {},
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
  })
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' })
  fireEvent(target, event)
}

function MenuHarness({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const [subOpen, setSubOpen] = useState(false)
  return (
    <div className='vbi-ce'>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button type='button'>Open menu</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub open={subOpen} onOpenChange={setSubOpen}>
            <DropdownMenuSubTrigger>Submenu</DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
                <DropdownMenuItem>Sub item 1</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuItem>Plain item</DropdownMenuItem>
          <DropdownMenuItem disabled>Disabled item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

const salesField: SourceField = {
  id: 'sales',
  name: 'sales',
  type: 'number',
}

const salesMeasure: Measure = {
  id: 'm1',
  field: 'sales',
  alias: 'sales',
  encoding: 'yAxis',
  aggregate: { func: 'sum' },
}

const baseConfig: QueryConfig = {
  chartType: 'column',
  queryMode: 'aggregate',
  dimensions: [],
  measures: [salesMeasure],
  calculations: [],
  whereFilter: { id: 'root', op: 'and', conditions: [] },
  havingFilter: { id: 'root', op: 'and', conditions: [] },
}

function BindingOptionsHarness({
  onSave = rs.fn(),
  onFilters = rs.fn(),
  onDetail = rs.fn(),
}: {
  onSave?: ReturnType<typeof rs.fn>
  onFilters?: ReturnType<typeof rs.fn>
  onDetail?: ReturnType<typeof rs.fn>
}) {
  return (
    <I18nProvider locale='zh-CN'>
      <div className='vbi-ce'>
        <DropdownMenu open>
          <DropdownMenuTrigger asChild>
            <button type='button'>求和(sales)</button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <BindingOptions
              item={salesMeasure}
              role='measures'
              field={salesField}
              config={baseConfig}
              onSave={onSave}
              onFilters={onFilters}
              onDetail={onDetail}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </I18nProvider>
  )
}

describe('DropdownMenu input modality & flicker prevention', () => {
  test('switches data-input-mode between pointer and keyboard and syncs submenus', async () => {
    render(<MenuHarness defaultOpen />)

    fireEvent.click(screen.getByRole('menuitem', { name: 'Submenu' }))
    const subContent = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]')
      expect(el).not.toBeNull()
      return el!
    })
    const content = document.querySelector<HTMLElement>('[data-slot="dropdown-menu-content"]')!
    expect(content).toHaveAttribute('data-input-mode', 'pointer')
    expect(subContent).toHaveAttribute('data-input-mode', 'pointer')

    // Bare modifier keys must not switch to keyboard mode
    fireEvent.keyDown(content, { key: 'Shift' })
    expect(content).toHaveAttribute('data-input-mode', 'pointer')

    // Navigation key switches both root content and submenu content to keyboard mode
    fireEvent.keyDown(content, { key: 'ArrowDown' })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')
    expect(subContent).toHaveAttribute('data-input-mode', 'keyboard')

    // Non-mouse pointermove does not switch back to pointer mode
    dispatchPointer(content, 'pointermove', { pointerType: 'touch', clientX: 10, clientY: 10 })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')

    // First mouse pointermove records position and switches back to pointer mode
    dispatchPointer(content, 'pointermove', { pointerType: 'mouse', clientX: 20, clientY: 20 })
    expect(content).toHaveAttribute('data-input-mode', 'pointer')
    expect(subContent).toHaveAttribute('data-input-mode', 'pointer')

    // Back to keyboard mode, then a synthetic pointermove at the exact same coordinates must stay in keyboard mode
    fireEvent.keyDown(content, { key: 'ArrowDown' })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')
    dispatchPointer(content, 'pointermove', { pointerType: 'mouse', clientX: 20, clientY: 20 })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')

    // Genuine mouse movement (changed coordinates) switches back to pointer mode
    dispatchPointer(content, 'pointermove', { pointerType: 'mouse', clientX: 25, clientY: 20 })
    expect(content).toHaveAttribute('data-input-mode', 'pointer')
    expect(subContent).toHaveAttribute('data-input-mode', 'pointer')

    // Pointer down also resets to pointer mode
    fireEvent.keyDown(content, { key: 'ArrowUp' })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')
    dispatchPointer(content, 'pointerdown', { pointerType: 'mouse' })
    expect(content).toHaveAttribute('data-input-mode', 'pointer')
  })

  test('starts menu content in keyboard mode when opened from trigger via keyboard', async () => {
    render(<MenuHarness defaultOpen={false} />)
    const trigger = screen.getByRole('button', { name: 'Open menu' })

    fireEvent.keyDown(trigger, { key: 'Enter' })
    const content = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-slot="dropdown-menu-content"]')
      expect(el).not.toBeNull()
      return el!
    })
    expect(content).toHaveAttribute('data-input-mode', 'keyboard')
  })

  test('menu items omit transition-colors so hover switching never flashes through a fade frame', async () => {
    render(<MenuHarness defaultOpen />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Submenu' }))
    await screen.findByRole('menuitem', { name: 'Sub item 1' })
    const items = document.querySelectorAll('[data-slot="dropdown-menu-item"], [data-slot="dropdown-menu-sub-trigger"]')
    expect(items.length).toBeGreaterThan(0)
    for (const item of items) {
      expect(item.className).not.toContain('transition-colors')
    }
  })
})

describe('BindingOptions submenu dwell and focus-outside coordination', () => {
  test('cancels pending dwell timer when submenu switches early and guards stale hover', async () => {
    const onSave = rs.fn()
    const onDetail = rs.fn()
    render(<BindingOptionsHarness onSave={onSave} onDetail={onDetail} />)

    const aggTrigger = screen.getByRole('menuitem', { name: /聚合方式/ })
    const encodingTrigger = screen.getByRole('menuitem', { name: /视觉编码/ })
    const formatItem = screen.getByRole('menuitem', { name: /数值格式/ })

    // Open 聚合方式 submenu via click
    fireEvent.click(aggTrigger)
    expect(await screen.findByRole('menuitemradio', { name: '求和' })).toBeInTheDocument()

    // Hovering 视觉编码 schedules the 300ms dwell fallback, but switching submenu before 300ms cancels it
    rs.useFakeTimers()
    try {
      const origMatches = HTMLElement.prototype.matches
      let hoveredEl: Element | null = encodingTrigger
      const matchesSpy = rs.spyOn(HTMLElement.prototype, 'matches').mockImplementation(function (
        this: HTMLElement,
        selector: string,
      ) {
        if (selector === ':hover') {
          return this === hoveredEl || (hoveredEl !== null && this.contains(hoveredEl))
        }
        return origMatches.call(this, selector)
      })

      try {
        dispatchPointer(encodingTrigger, 'pointerover', { pointerType: 'mouse' })
        // Simulate Radix opening 视觉编码 submenu early (e.g. at 100ms)
        fireEvent.click(encodingTrigger)
        expect(screen.getByRole('menuitemradio', { name: 'Y 轴' })).toBeInTheDocument()

        // Move hover to formatItem; after 300ms dwell closes 视觉编码 and focuses formatItem
        hoveredEl = formatItem
        dispatchPointer(formatItem, 'pointerover', { pointerType: 'mouse' })
        act(() => {
          rs.advanceTimersByTime(300)
        })
        expect(screen.queryByRole('menuitemradio', { name: 'Y 轴' })).not.toBeInTheDocument()
        expect(document.activeElement).toBe(formatItem)

        // Reopen 聚合方式, enter formatItem, then lose hover before 300ms -> stale dwell must no-op
        fireEvent.click(aggTrigger)
        expect(screen.getByRole('menuitemradio', { name: '求和' })).toBeInTheDocument()
        hoveredEl = formatItem
        dispatchPointer(formatItem, 'pointerover', { pointerType: 'mouse' })
        hoveredEl = null
        act(() => {
          rs.advanceTimersByTime(300)
        })
        expect(screen.getByRole('menuitemradio', { name: '求和' })).toBeInTheDocument()
      } finally {
        matchesSpy.mockRestore()
      }
    } finally {
      rs.useRealTimers()
    }
  })

  test('handles narrow viewport inline page mode and back navigation', async () => {
    const onSave = rs.fn()
    render(<BindingOptionsHarness onSave={onSave} />)

    const menu = document.querySelector<HTMLElement>('[role="menu"]')!
    const rectSpy = rs.spyOn(menu, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      right: window.innerWidth - 10,
      top: 10,
      bottom: 200,
      width: window.innerWidth - 20,
      height: 190,
      x: 10,
      y: 10,
      toJSON: () => ({}),
    })

    try {
      fireEvent.click(screen.getByRole('menuitem', { name: /排序/ }))
      expect(await screen.findByRole('menuitemradio', { name: '升序' })).toBeInTheDocument()

      // ArrowLeft returns to root options
      fireEvent.keyDown(screen.getByRole('menuitemradio', { name: '升序' }), { key: 'ArrowLeft' })
      expect(await screen.findByRole('menuitem', { name: /聚合方式/ })).toBeInTheDocument()

      // Selecting an option saves it
      fireEvent.click(screen.getByRole('menuitem', { name: /排序/ }))
      fireEvent.click(await screen.findByRole('menuitemradio', { name: '降序' }))
      expect(onSave).toHaveBeenCalledWith({ sort: { order: 'desc' } })
    } finally {
      rectSpy.mockRestore()
    }
  })
})
