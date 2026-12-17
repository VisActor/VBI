import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { forwardRef, memo, useRef, type ComponentProps, type ReactNode } from 'react'

import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { FieldPicker } from './FieldList'
import type { Shelf as ShelfRole, SourceDrag } from './model'

export const ShelfIconButton = forwardRef<HTMLButtonElement, ComponentProps<typeof Button>>(function ShelfIconButton(
  { className, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      type='button'
      size='icon-sm'
      variant='ghost'
      className={cn(
        'size-6 rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        className,
      )}
      {...props}
    />
  )
})

export const Shelf = memo(function Shelf({
  role,
  label,
  labelSlot,
  addLabel,
  fields,
  onAdd,
  onPick,
  onDrop,
  actions,
  children,
}: {
  role: ShelfRole
  label: string
  labelSlot?: ReactNode
  addLabel: string
  fields: SourceField[]
  onAdd?: (f: SourceField) => void
  onPick?: (anchor: HTMLButtonElement) => void
  onDrop: (drag: SourceDrag, before: string | undefined, anchor: HTMLButtonElement) => void
  actions?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  const addButton = useRef<HTMLButtonElement>(null)
  const { setNodeRef, isOver } = useDroppable({
    id: role,
    data: {
      drop: (source: SourceDrag, before?: string) => {
        if (addButton.current) {
          onDrop(source, before, addButton.current)
        }
      },
    },
  })
  const trigger = (
    <ShelfIconButton
      ref={addButton}
      data-shelf-add
      aria-label={t('sql_vq_add_to', { shelf: label })}
      aria-haspopup='dialog'
      onClick={onPick ? (event) => onPick(event.currentTarget) : undefined}
    >
      <Plus className='size-3.5 shrink-0' />
    </ShelfIconButton>
  )
  return (
    <section
      aria-label={label}
      data-shelf={role}
      ref={setNodeRef}
      className='relative flex min-h-[34px] min-w-0 items-start gap-2 py-0.5'
    >
      <div className='flex min-h-[30px] w-22 shrink-0 items-center'>
        {labelSlot ?? <span className='truncate text-xs font-medium text-muted-foreground'>{label}</span>}
      </div>
      <div
        className={cn(
          'flex min-h-[30px] min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md px-1 py-0.5 transition-colors',
          isOver
            ? 'bg-primary/10 ring-1 ring-primary/25'
            : 'bg-muted/65 hover:bg-muted dark:bg-muted/40 dark:hover:bg-muted/65',
        )}
      >
        {children}
        <span className='inline-flex shrink-0 items-center gap-1.5'>
          {onAdd ? (
            <FieldPicker fields={fields} onChoose={onAdd} trigger={trigger} tooltip={addLabel} />
          ) : (
            <SimpleTooltip content={addLabel} side='top'>
              {trigger}
            </SimpleTooltip>
          )}
          {actions}
        </span>
      </div>
    </section>
  )
})
