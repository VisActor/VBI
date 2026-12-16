import type * as React from 'react'

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

interface SimpleTooltipProps {
  content: React.ReactNode
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  disabled?: boolean
  contentClassName?: string
  contentStyle?: React.CSSProperties
  delayDuration?: number
  sideOffset?: number
  hideArrow?: boolean
}

export function SimpleTooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  disabled,
  contentClassName,
  contentStyle,
  delayDuration,
  sideOffset,
  hideArrow,
}: SimpleTooltipProps) {
  if (disabled || content === undefined || content === null || content === '') {
    return <>{children}</>
  }
  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        sideOffset={sideOffset}
        hideArrow={hideArrow}
        align={align}
        className={contentClassName}
        style={contentStyle}
      >
        {content}
      </TooltipContent>
    </Tooltip>
  )
}
