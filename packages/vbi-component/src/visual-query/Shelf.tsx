import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { memo, useRef, type ReactNode } from 'react'

import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { FieldPicker } from './FieldList'
import type { Shelf as ShelfRole, SourceDrag } from './model'

export const Shelf = memo(function Shelf({
  role,
  label,
  addLabel,
  fields,
  onAdd,
  onPick,
  onDrop,
  actions,
  trailing,
  children,
}: {
  role: ShelfRole
  label: string
  addLabel: string
  fields: SourceField[]
  onAdd?: (f: SourceField) => void
  onPick?: (anchor: HTMLButtonElement) => void
  onDrop: (drag: SourceDrag, before: string | undefined, anchor: HTMLButtonElement) => void
  actions?: ReactNode
  trailing?: ReactNode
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
    <Button
      ref={addButton}
      data-shelf-add
      size='icon-sm'
      variant='ghost'
      type='button'
      className='size-6 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground'
      aria-label={t('sql_vq_add_to', { shelf: label })}
      aria-haspopup='dialog'
      onClick={onPick ? (event) => onPick(event.currentTarget) : undefined}
    >
      <Plus className='size-3.5 shrink-0' />
    </Button>
  )
  return (
    <section
      aria-label={label}
      data-shelf={role}
      ref={setNodeRef}
      className={cn('relative flex min-h-[34px] min-w-0 gap-2 py-0.5', trailing ? 'items-start' : 'items-center')}
    >
      <span className={cn('w-20 shrink-0 text-xs font-medium text-muted-foreground', trailing && 'pt-1.5')}>
        {label}
      </span>
      <div className='flex min-w-0 flex-1 items-start gap-1'>
        <div
          className={cn(
            'flex min-h-[30px] min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md px-1 py-0.5',
            isOver ? 'bg-primary/10' : 'bg-muted/20',
          )}
        >
          {children}
          {onAdd ? (
            <FieldPicker fields={fields} onChoose={onAdd} trigger={trigger} tooltip={addLabel} />
          ) : (
            <SimpleTooltip content={addLabel} side='top'>
              {trigger}
            </SimpleTooltip>
          )}
          {actions}
        </div>
        {trailing && <div className='mt-0.5 flex shrink-0 items-center'>{trailing}</div>}
      </div>
    </section>
  )
})
