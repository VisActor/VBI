import { AlertCircle, Loader2 } from 'lucide-react'
import type { FC, ReactNode } from 'react'

interface SimpleStateProps {
  message: string
}

export const NoSelection: FC<SimpleStateProps> = ({ message }) => (
  <div className='flex h-full items-center justify-center text-xs text-muted-foreground'>{message}</div>
)

export const LoadingPlaceholder: FC<SimpleStateProps> = ({ message }) => (
  <div className='flex h-full flex-col items-center justify-center gap-2 text-muted-foreground'>
    <Loader2 className='size-6 animate-spin' />
    <div className='max-w-sm whitespace-pre-line px-4 text-center text-xs'>{message}</div>
  </div>
)

interface ErrorBlockProps {
  children?: ReactNode
  actionLabel?: string
  title: string
  detail?: string
  onAction?: () => void
}

export const ErrorBlock: FC<ErrorBlockProps> = ({ actionLabel, title, detail, children, onAction }) => (
  <div className='flex h-full items-start gap-2 overflow-auto p-4'>
    <AlertCircle className='mt-0.5 size-4 shrink-0 text-destructive' />
    <div className='flex min-w-0 flex-col gap-1'>
      <div className='text-sm font-medium text-destructive'>{title}</div>
      {detail ? <div className='whitespace-pre-wrap break-words text-xs text-destructive'>{detail}</div> : null}
      {children}
      {actionLabel && onAction ? (
        <button
          type='button'
          className='mt-1 w-fit cursor-pointer rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  </div>
)
