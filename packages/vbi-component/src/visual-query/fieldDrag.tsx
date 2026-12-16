import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDndContext,
  useDraggable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type Modifier,
} from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'
import { memo, useCallback, useEffect, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePortalContainer } from '../components/ui/portal-context'
import type { SourceDrag } from './model'

export function useFieldDrag(source: SourceDrag, label: string) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: source.bindingId ? `${source.from}:${source.bindingId}` : `field:${source.fieldId}`,
    data: { source, label },
  })
  return {
    ref: setNodeRef,
    'data-field-drag': source.fieldId,
    'data-binding': source.bindingId,
    'data-dragging': isDragging || undefined,
    onPointerDownCapture(event: PointerEvent<HTMLElement>) {
      if (!(event.target as Element).closest('[data-drag-action]')) {
        listeners?.onPointerDown(event)
      }
    },
  }
}

export const DraggableField = memo(function DraggableField({
  source,
  label,
  className,
  children,
}: {
  source: SourceDrag
  label: string
  className?: string
  children: ReactNode
}) {
  const drag = useFieldDrag(source, label)
  return (
    <div {...drag} className={`touch-none cursor-grab data-[dragging]:opacity-50 ${className ?? ''}`}>
      {children}
    </div>
  )
})

type Edge = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>
export interface DropPlacement {
  before?: string
  x: number
  y: number
  height: number
}

export function fieldPlacement(
  chips: { id?: string; rect: Edge }[],
  pointer: { x: number; y: number },
  shelf: Edge,
): DropPlacement | undefined {
  let closest: DropPlacement | undefined
  let rowGap = Infinity
  let edgeGap = Infinity
  for (const [index, { id, rect }] of chips.entries()) {
    const dy = Math.max(rect.top - pointer.y, pointer.y - rect.bottom, 0)
    const after = id !== undefined && pointer.x > (rect.left + rect.right) / 2
    const x = after ? rect.right + 2 : rect.left - 2
    const dx = Math.abs(x - pointer.x)
    if (dy < rowGap || (dy === rowGap && dx < edgeGap)) {
      rowGap = dy
      edgeGap = dx
      closest = {
        before: after ? chips[index + 1]?.id : id,
        x: x - shelf.left,
        y: rect.top - shelf.top,
        height: rect.bottom - rect.top,
      }
    }
  }
  return closest
}

const locateFieldDrop: CollisionDetection = (args) => {
  const [hit] = pointerWithin(args)
  const container = hit?.data?.droppableContainer
  const shelf: HTMLElement | undefined = container?.node.current
  if (!shelf || !args.pointerCoordinates) {
    return []
  }
  const chips = Array.from(shelf.querySelectorAll<HTMLElement>('[data-binding], [data-shelf-add]'), (node) => ({
    id: node.dataset.binding,
    rect: node.getBoundingClientRect(),
  }))
  const placement = fieldPlacement(chips, args.pointerCoordinates, shelf.getBoundingClientRect())
  return placement ? [{ id: hit.id, data: { placement, drop: container.data.current.drop } }] : []
}

const followPointer: Modifier = ({ activatorEvent, activeNodeRect, transform }) => {
  const point = activatorEvent && getEventCoordinates(activatorEvent)
  if (!point || !activeNodeRect) {
    return transform
  }
  return {
    ...transform,
    x: transform.x + point.x - activeNodeRect.left + 12,
    y: transform.y + point.y - activeNodeRect.top + 10,
  }
}

const FieldDragPreview = memo(function FieldDragPreview() {
  const { active, collisions, droppableContainers } = useDndContext()
  const portalContainer = usePortalContainer()
  const dragging = !!active
  useEffect(() => {
    if (!dragging) {
      return
    }
    const consumeEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
      }
    }
    document.addEventListener('keydown', consumeEscape, true)
    return () => document.removeEventListener('keydown', consumeEscape, true)
  }, [dragging])
  if (typeof document === 'undefined' || !active) {
    return null
  }
  const hit = collisions?.[0]
  const shelf = hit && droppableContainers.get(hit.id)?.node.current
  const placement: DropPlacement | undefined = hit?.data?.placement
  return (
    <>
      {shelf &&
        placement &&
        createPortal(
          <span
            aria-hidden
            data-drop-indicator
            data-before={placement.before ?? ''}
            className='pointer-events-none absolute z-10 w-0.5 -translate-x-1/2 rounded-full bg-blue-600 dark:bg-blue-400 before:absolute before:-top-0.5 before:left-1/2 before:size-1.5 before:-translate-x-1/2 before:rounded-full before:bg-inherit'
            style={{
              left: placement.x,
              top: placement.y,
              height: placement.height,
            }}
          />,
          shelf,
        )}
      {createPortal(
        <DragOverlay dropAnimation={null} modifiers={[followPointer]} style={{ pointerEvents: 'none' }}>
          <span className='block w-fit max-w-56 truncate rounded-md border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground shadow-sm'>
            {active.data.current?.label}
          </span>
        </DragOverlay>,
        portalContainer ?? document.body,
      )}
    </>
  )
})

export const FieldDragContext = memo(function FieldDragContext({ children }: { children: ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const handleDragEnd = useCallback(
    ({ active, collisions }: Parameters<NonNullable<React.ComponentProps<typeof DndContext>['onDragEnd']>>[0]) => {
      const match = collisions?.[0]?.data
      if (match && active.data.current) {
        match.drop(active.data.current.source, match.placement.before)
      }
    },
    [],
  )
  return (
    <DndContext sensors={sensors} collisionDetection={locateFieldDrop} onDragEnd={handleDragEnd}>
      {children}
      <FieldDragPreview />
    </DndContext>
  )
})
