import { ChevronDown, ChevronUp, GripVertical, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '../components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { sourceFieldRole, type SourceField } from '../query/sourceFields'
import { FieldIcon } from './FieldIcon'
import styles from './editor.module.css'
import { DraggableField } from './fieldDrag'
import motion from './menuMotion.module.css'
import type { Role } from './model'

const DEFAULT_VISIBLE_PER_GROUP = 8

function SidebarFieldList({
  fields,
  onChoose,
  activeFieldIds,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  activeFieldIds?: ReadonlySet<string>
}) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Record<Role, boolean>>({
    dimensions: false,
    measures: false,
  })

  const normalizedTerm = search.trim().toLocaleLowerCase()
  const filteredFields = useMemo(
    () => (normalizedTerm ? fields.filter((field) => field.name.toLocaleLowerCase().includes(normalizedTerm)) : fields),
    [fields, normalizedTerm],
  )

  const groups = useMemo(
    () =>
      (['dimensions', 'measures'] as const)
        .map((role) => ({
          role,
          items: filteredFields.filter((field) => sourceFieldRole(field) === role),
        }))
        .filter((group) => group.items.length > 0),
    [filteredFields],
  )

  return (
    <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <div className='shrink-0 border-b border-border/60 px-2.5 pb-2.5'>
        <div className='flex h-7 items-center gap-1.5 rounded-md border border-border/80 bg-background px-2 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20'>
          <Search className='size-3.5 shrink-0 text-muted-foreground/75' strokeWidth={1.6} aria-hidden />
          <input
            type='text'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('sql_vq_search')}
            placeholder={t('sql_vq_search')}
            className='h-full w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/75 outline-none'
          />
          {search && (
            <button
              type='button'
              aria-label={t('clear')}
              onClick={() => setSearch('')}
              className='inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer'
            >
              <X className='size-3' strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div className={cn(styles.sidebarScroll, 'min-h-0 flex-1 overflow-y-auto px-2 py-2')}>
        {!groups.length ? (
          <div className='px-2 py-6 text-center text-xs text-muted-foreground'>{t('sql_vq_no_fields')}</div>
        ) : (
          <div className='flex flex-col gap-2.5 pb-1'>
            {groups.map(({ role, items }, groupIndex) => {
              const isExpanded = Boolean(normalizedTerm) || expanded[role]
              const hasMore = items.length > DEFAULT_VISIBLE_PER_GROUP
              const shown = isExpanded ? items : items.slice(0, DEFAULT_VISIBLE_PER_GROUP)
              const remaining = items.length - DEFAULT_VISIBLE_PER_GROUP

              return (
                <section
                  key={role}
                  aria-label={t(`sql_vq_${role}`)}
                  className={cn(groupIndex > 0 && 'border-t border-border/60 pt-2.5')}
                >
                  <div className='mb-1 flex items-center justify-between px-1.5'>
                    <span className='text-[11px] font-medium text-muted-foreground'>{t(`sql_vq_${role}`)}</span>
                    <span className='text-[10px] tabular-nums text-muted-foreground/80'>{items.length}</span>
                  </div>
                  <div className='flex flex-col gap-0.5'>
                    {shown.map((field) => {
                      const active = activeFieldIds?.has(field.id)
                      return (
                        <DraggableField key={field.id} source={{ fieldId: field.id }} label={field.name}>
                          <button
                            type='button'
                            aria-label={field.name}
                            title={field.name}
                            onClick={() => onChoose(field)}
                            className={cn(
                              'group flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] transition-colors cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                              active
                                ? 'bg-accent/70 font-medium text-accent-foreground hover:bg-accent'
                                : 'font-normal text-foreground/90 hover:bg-accent/70 hover:text-accent-foreground',
                            )}
                          >
                            <FieldIcon field={field} role={role} />
                            <span className='min-w-0 flex-1 truncate'>{field.name}</span>
                            {active && (
                              <span
                                aria-hidden
                                className={cn(
                                  'size-1.5 shrink-0 rounded-full group-hover:hidden',
                                  role === 'dimensions'
                                    ? 'bg-blue-500 dark:bg-blue-400'
                                    : 'bg-green-500 dark:bg-green-400',
                                )}
                              />
                            )}
                            <GripVertical
                              aria-hidden
                              className='hidden size-3 shrink-0 text-muted-foreground/60 group-hover:inline-block'
                              strokeWidth={1.75}
                            />
                          </button>
                        </DraggableField>
                      )
                    })}
                  </div>
                  {hasMore && !normalizedTerm && (
                    <Button
                      type='button'
                      variant='ghost'
                      size='xs'
                      onClick={() =>
                        setExpanded((current) => ({
                          ...current,
                          [role]: !current[role],
                        }))
                      }
                      className='mt-1 h-6 w-full justify-center gap-1 rounded-md text-[11px] font-normal text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className='size-3' strokeWidth={1.75} />
                          {t('sql_vq_collapse')}
                        </>
                      ) : (
                        <>
                          <ChevronDown className='size-3' strokeWidth={1.75} />
                          {t('sql_vq_expand_all')} ({remaining})
                        </>
                      )}
                    </Button>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export function FieldList({
  fields,
  onChoose,
  draggable,
  autoFocus,
  activeFieldIds,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  draggable?: boolean
  autoFocus?: boolean
  activeFieldIds?: ReadonlySet<string>
}) {
  const { t } = useTranslation()

  if (draggable) {
    return <SidebarFieldList fields={fields} onChoose={onChoose} activeFieldIds={activeFieldIds} />
  }

  return (
    <Command
      label={t('sql_vq_search')}
      className='min-h-0 min-w-0 flex-1 rounded-none bg-transparent [&>[data-slot=command-input-wrapper]>svg]:size-3.5 [&>[data-slot=command-input-wrapper]>svg]:stroke-[1.5] [&>[data-slot=command-input-wrapper]]:mx-1.5 [&>[data-slot=command-input-wrapper]]:my-1 [&>[data-slot=command-input-wrapper]]:h-7 [&>[data-slot=command-input-wrapper]]:shrink-0 [&>[data-slot=command-input-wrapper]]:rounded-md [&>[data-slot=command-input-wrapper]]:border [&>[data-slot=command-input-wrapper]]:bg-background [&>[data-slot=command-input-wrapper]]:px-2'
      filter={(_id, search, keywords) =>
        keywords?.some((name) => name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) ? 1 : 0
      }
    >
      <CommandInput
        autoFocus={autoFocus}
        aria-label={t('sql_vq_search')}
        placeholder={t('sql_vq_search')}
        className='h-7 text-xs'
      />
      <CommandList className={cn(styles.sidebarScroll, 'min-h-0 max-h-none flex-1 px-1 pb-1')}>
        <CommandEmpty className='px-2 py-3 text-xs text-muted-foreground'>{t('sql_vq_no_fields')}</CommandEmpty>
        {(['dimensions', 'measures'] as const).map((role) => {
          const group = fields.filter((field) => sourceFieldRole(field) === role)
          if (!group.length) {
            return null
          }
          return (
            <CommandGroup key={role} heading={t(`sql_vq_${role}`)}>
              {group.map((field) => (
                <CommandItem
                  key={field.id}
                  value={field.id}
                  keywords={[field.name]}
                  aria-label={field.name}
                  title={field.name}
                  className='min-h-7 gap-2 py-1 text-[12.5px]'
                  onSelect={() => onChoose(field)}
                >
                  <FieldIcon field={field} role={role} />
                  <span className='truncate'>{field.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )
        })}
      </CommandList>
    </Command>
  )
}

export function FieldPicker({
  fields,
  onChoose,
  trigger,
  header,
}: {
  fields: SourceField[]
  onChoose: (field: SourceField) => void
  trigger: React.ReactElement
  header?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align='start'
        className={`${motion.surface} flex max-h-[min(24rem,var(--radix-popover-content-available-height))] w-60 flex-col p-1`}
      >
        {header}
        <FieldList
          fields={fields}
          onChoose={(field) => {
            setOpen(false)
            onChoose(field)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
