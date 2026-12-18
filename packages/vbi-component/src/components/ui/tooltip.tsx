import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import * as React from 'react'

import { cn } from '../../lib/utils'
import { usePortalContainer } from './portal-context'

const HasTooltipProviderContext = React.createContext(false)

function TooltipProvider({
  delayDuration = 300,
  disableHoverableContent = true,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <HasTooltipProviderContext.Provider value={true}>
      <TooltipPrimitive.Provider
        data-slot='tooltip-provider'
        delayDuration={delayDuration}
        disableHoverableContent={disableHoverableContent}
        {...props}
      />
    </HasTooltipProviderContext.Provider>
  )
}

function Tooltip({
  delayDuration,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root> & { delayDuration?: number }) {
  const hasProvider = React.useContext(HasTooltipProviderContext)
  if (hasProvider && delayDuration === undefined) {
    return <TooltipPrimitive.Root data-slot='tooltip' {...props} />
  }
  return (
    <TooltipProvider delayDuration={delayDuration}>
      <TooltipPrimitive.Root data-slot='tooltip' {...props} />
    </TooltipProvider>
  )
}

function TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot='tooltip-trigger' {...props} />
}

function TooltipContent({
  className,
  sideOffset = 4,
  hideArrow = false,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  hideArrow?: boolean
}) {
  const portalContainer = usePortalContainer()
  return (
    <TooltipPrimitive.Portal container={portalContainer ?? undefined}>
      <TooltipPrimitive.Content
        data-slot='tooltip-content'
        translate='no'
        sideOffset={sideOffset}
        className={cn(
          'pointer-events-none select-none bg-zinc-900 text-zinc-50 shadow-md dark:bg-zinc-950 dark:ring-1 dark:ring-white/15 dark:shadow-[0_8px_24px_rgba(0,0,0,0.65)] z-50 w-fit origin-(--radix-tooltip-content-transform-origin) rounded-md px-2.5 py-1.5 text-xs leading-snug',
          className,
        )}
        {...props}
      >
        {children}
        {!hideArrow && (
          <TooltipPrimitive.Arrow className='bg-zinc-900 fill-zinc-900 dark:bg-zinc-950 dark:fill-zinc-950 z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px]' />
        )}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
