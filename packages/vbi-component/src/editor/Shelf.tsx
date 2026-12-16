import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

import { Button } from '../components/ui/button'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { FieldPicker } from './FieldList'
import type { Shelf as ShelfRole, SourceDrag } from './model'

export function Shelf({
  role,
  label,
  addLabel,
  fields,
  onAdd,
  onPick,
  onDrop,
  children,
}: {
  role: ShelfRole
  label: string
  addLabel: string
  fields: SourceField[]
  onAdd?: (f: SourceField) => void
  onPick?: (anchor: HTMLButtonElement) => void
  onDrop: (drag: SourceDrag, before: string | undefined, anchor: HTMLButtonElement) => void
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
      size='xs'
      variant='ghost'
      type='button'
      className='h-6 gap-1 rounded-full border border-dashed border-border/75 px-2 text-xs font-normal text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground'
      aria-label={t('sql_vq_add_to', { shelf: label })}
      aria-haspopup='dialog'
      onClick={onPick ? (event) => onPick(event.currentTarget) : undefined}
    >
      <Plus className='size-3 shrink-0' />
      <span>{addLabel}</span>
    </Button>
  )
  return (
    <section
      aria-label={label}
      data-shelf={role}
      ref={setNodeRef}
      className='relative flex min-h-[34px] min-w-0 items-center gap-2 py-0.5'
    >
      <span className='w-20 shrink-0 text-xs font-medium text-muted-foreground'>{label}</span>
      <div
        className={cn(
          'flex min-h-[30px] min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md px-1 py-0.5',
          isOver ? 'bg-primary/10' : 'bg-muted/20',
        )}
      >
        {children}
        {onAdd ? <FieldPicker fields={fields} onChoose={onAdd} trigger={trigger} /> : trigger}
      </div>
    </section>
  )
}
