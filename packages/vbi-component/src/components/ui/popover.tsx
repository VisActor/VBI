import * as PopoverPrimitive from '@radix-ui/react-popover'
import type * as React from 'react'

import { cn } from '../../lib/utils'
import { usePortalContainer } from './portal-context'

function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot='popover' {...props} />
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot='popover-trigger' {...props} />
}

function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot='popover-anchor' {...props} />
}

function PopoverContent({
  className,
  align = 'center',
  sideOffset = 4,
  portalContainer,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & {
  portalContainer?: HTMLElement | null
}) {
  const defaultPortalContainer = usePortalContainer()
  return (
    <PopoverPrimitive.Portal container={portalContainer ?? defaultPortalContainer ?? undefined}>
      <PopoverPrimitive.Content
        data-slot='popover-content'
        translate='no'
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 w-fit origin-(--radix-popover-content-transform-origin) rounded-md p-4 shadow-md outline-hidden bg-popover text-popover-foreground ring-1 ring-foreground/10',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger }
