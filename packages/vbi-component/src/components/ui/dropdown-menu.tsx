import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { CheckIcon, ChevronRightIcon, CircleIcon } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ComponentProps,
  type PointerEvent,
  type Ref,
} from 'react'

import { cn } from '../../lib/utils'
import { usePortalContainer } from './portal-context'

type MenuInputMode = 'pointer' | 'keyboard'

interface DropdownMenuInputContextValue {
  registerContent: (node: HTMLElement | null) => () => void
  setInputMode: (mode: MenuInputMode) => void
  onPointerMove: (event: PointerEvent) => void
}

const DropdownMenuInputContext = createContext<DropdownMenuInputContextValue | null>(null)

function isNavigationKey(key: string) {
  return key !== 'Shift' && key !== 'Control' && key !== 'Alt' && key !== 'Meta'
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') {
    ref(value)
  } else if (ref) {
    ref.current = value
  }
}

function useMenuContentBindings(
  forwardedRef: Ref<HTMLDivElement> | undefined,
  props: Pick<
    ComponentProps<typeof DropdownMenuPrimitive.Content>,
    'onKeyDownCapture' | 'onPointerMoveCapture' | 'onPointerDownCapture'
  >,
) {
  const input = useContext(DropdownMenuInputContext)
  const cleanupRef = useRef<(() => void) | undefined>(undefined)

  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      cleanupRef.current?.()
      cleanupRef.current = node && input ? input.registerContent(node) : undefined
      setRef(forwardedRef, node)
    },
    [forwardedRef, input],
  )

  return {
    ref,
    onKeyDownCapture: (event: Parameters<NonNullable<typeof props.onKeyDownCapture>>[0]) => {
      props.onKeyDownCapture?.(event)
      if (isNavigationKey(event.key)) {
        input?.setInputMode('keyboard')
      }
    },
    onPointerMoveCapture: (event: Parameters<NonNullable<typeof props.onPointerMoveCapture>>[0]) => {
      props.onPointerMoveCapture?.(event)
      input?.onPointerMove(event)
    },
    onPointerDownCapture: (event: Parameters<NonNullable<typeof props.onPointerDownCapture>>[0]) => {
      props.onPointerDownCapture?.(event)
      input?.setInputMode('pointer')
    },
  }
}

function DropdownMenu({ ...props }: ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const inputModeRef = useRef<MenuInputMode>('pointer')
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)
  const contentNodesRef = useRef<Set<HTMLElement>>(new Set())

  const setInputMode = useCallback((mode: MenuInputMode) => {
    if (inputModeRef.current === mode) {
      return
    }
    inputModeRef.current = mode
    for (const node of contentNodesRef.current) {
      node.dataset.inputMode = mode
    }
  }, [])

  const registerContent = useCallback((node: HTMLElement | null) => {
    if (!node) {
      return () => {}
    }
    node.dataset.inputMode = inputModeRef.current
    contentNodesRef.current.add(node)
    return () => {
      contentNodesRef.current.delete(node)
    }
  }, [])

  const onPointerMove = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        return
      }
      const prev = lastPointerRef.current
      if (prev && prev.x === event.clientX && prev.y === event.clientY) {
        return
      }
      lastPointerRef.current = { x: event.clientX, y: event.clientY }
      setInputMode('pointer')
    },
    [setInputMode],
  )

  const contextValue = useMemo(
    () => ({
      registerContent,
      setInputMode,
      onPointerMove,
    }),
    [onPointerMove, registerContent, setInputMode],
  )

  return (
    <DropdownMenuInputContext.Provider value={contextValue}>
      <DropdownMenuPrimitive.Root data-slot='dropdown-menu' {...props} />
    </DropdownMenuInputContext.Provider>
  )
}

function DropdownMenuPortal({ container, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  const portalContainer = usePortalContainer()
  return (
    <DropdownMenuPrimitive.Portal
      data-slot='dropdown-menu-portal'
      container={container ?? portalContainer ?? undefined}
      {...props}
    />
  )
}

function DropdownMenuTrigger({
  onKeyDown,
  onPointerDown,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  const input = useContext(DropdownMenuInputContext)
  return (
    <DropdownMenuPrimitive.Trigger
      data-slot='dropdown-menu-trigger'
      onKeyDown={(event) => {
        if (isNavigationKey(event.key)) {
          input?.setInputMode('keyboard')
        }
        onKeyDown?.(event)
      }}
      onPointerDown={(event) => {
        input?.setInputMode('pointer')
        onPointerDown?.(event)
      }}
      {...props}
    />
  )
}

function DropdownMenuContent({
  className,
  sideOffset = 4,
  ref: forwardedRef,
  onKeyDownCapture,
  onPointerMoveCapture,
  onPointerDownCapture,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  const portalContainer = usePortalContainer()
  const bindings = useMenuContentBindings(forwardedRef, {
    onKeyDownCapture,
    onPointerMoveCapture,
    onPointerDownCapture,
  })
  return (
    <DropdownMenuPrimitive.Portal container={portalContainer ?? undefined}>
      <DropdownMenuPrimitive.Content
        data-slot='dropdown-menu-content'
        translate='no'
        sideOffset={sideOffset}
        className={cn(
          'vbi-ce-scroll z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md p-1 shadow-md bg-popover text-popover-foreground ring-1 ring-foreground/10',
          className,
        )}
        {...props}
        {...bindings}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  inset?: boolean
  variant?: 'default' | 'destructive'
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot='dropdown-menu-item'
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset=true]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:text-destructive data-[variant=destructive]:[--vbi-menu-item-bg:color-mix(in_oklab,var(--destructive)_10%,transparent)] dark:data-[variant=destructive]:[--vbi-menu-item-bg:color-mix(in_oklab,var(--destructive)_20%,transparent)] data-[variant=destructive]:[--vbi-menu-item-fg:var(--destructive)]",
        className,
      )}
      {...props}
    />
  )
}

function DropdownMenuRadioGroup({ ...props }: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot='dropdown-menu-radio-group' {...props} />
}

function DropdownMenuRadioItem({
  className,
  children,
  indicator,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
  indicator?: React.ReactNode
}) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot='dropdown-menu-radio-item'
      className={cn(
        "relative flex cursor-pointer items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        indicator !== undefined && 'justify-between pl-2',
        className,
      )}
      {...props}
    >
      {indicator === undefined && (
        <span className='pointer-events-none absolute left-2 flex size-3.5 items-center justify-center'>
          <DropdownMenuPrimitive.ItemIndicator>
            <CircleIcon className='size-2 fill-current' />
          </DropdownMenuPrimitive.ItemIndicator>
        </span>
      )}
      {children}
      {indicator}
    </DropdownMenuPrimitive.RadioItem>
  )
}

function DropdownMenuRadioItemIndicator({ className }: { className?: string }) {
  return (
    <DropdownMenuPrimitive.ItemIndicator asChild>
      <CheckIcon className={cn('size-3.5 shrink-0', className)} aria-hidden />
    </DropdownMenuPrimitive.ItemIndicator>
  )
}

function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot='dropdown-menu-separator'
      className={cn('-mx-1 my-1 h-px bg-border/50', className)}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  return <DropdownMenuPrimitive.Sub data-slot='dropdown-menu-sub' {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  inset?: boolean
}) {
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot='dropdown-menu-sub-trigger'
      data-inset={inset}
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[inset=true]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className='ml-auto size-4' />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

function DropdownMenuSubContent({
  className,
  ref: forwardedRef,
  onKeyDownCapture,
  onPointerMoveCapture,
  onPointerDownCapture,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  const bindings = useMenuContentBindings(forwardedRef, {
    onKeyDownCapture,
    onPointerMoveCapture,
    onPointerDownCapture,
  })
  return (
    <DropdownMenuPrimitive.SubContent
      data-slot='dropdown-menu-sub-content'
      className={cn(
        'vbi-ce-scroll z-50 min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-md p-1 shadow-lg bg-popover text-popover-foreground ring-1 ring-foreground/10',
        className,
      )}
      {...props}
      {...bindings}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
}
