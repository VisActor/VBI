import { X } from 'lucide-react'
import { memo, useRef, useState, type RefObject } from 'react'

import { Button } from '../components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/dropdown-menu'
import { Popover, PopoverAnchor } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import type { QueryConfig, SourceField } from '../query/model'
import { BindingDetail, type BindingDetailKind } from './BindingDetail'
import { BindingOptions } from './BindingOptions'
import { FieldIcon, fieldTone } from './FieldIcon'
import { useFieldDrag } from './fieldDrag'
import motion from './menuMotion.module.css'
import type { Binding, BindingPatch, Role } from './model'
import styles from './shelfChip.module.css'

export const BindingMenu = memo(function BindingMenu({
  role,
  item,
  field,
  queryMode,
  configRef,
  onSave,
  onRemove,
  onFilters,
}: {
  role: Role
  item: Binding
  field: SourceField
  queryMode: QueryConfig['queryMode']
  configRef: RefObject<QueryConfig>
  onSave: (patch: BindingPatch) => void
  onRemove: () => void
  onFilters?: (anchor: HTMLButtonElement) => void
}) {
  const { t } = useTranslation()
  const trigger = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const pendingDetail = useRef<BindingDetailKind | 'filter' | undefined>(undefined)
  const nextDetailId = useRef(0)
  const [detail, setDetail] = useState<{ kind: BindingDetailKind; id: number }>()
  const [closingDetail, setClosingDetail] = useState<{ kind: BindingDetailKind; id: number }>()
  const activeDetail = detail ?? closingDetail
  const closeDetail = () => {
    setClosingDetail(detail)
    setDetail(undefined)
  }
  const filterCount = 'where' in item ? item.where?.conditions.length : 0
  const filterSummary = filterCount ? t('sql_vq_condition_count', { count: filterCount }) : undefined
  const aggregate = queryMode === 'detail' ? undefined : item.aggregate
  const name = aggregate
    ? `${t(`sql_vq_${role === 'measures' ? 'agg' : 'grain'}_${aggregate.func}`)}(${item.alias})`
    : item.alias
  const drag = useFieldDrag({ fieldId: field.id, bindingId: item.id, from: role }, name)

  return (
    <Popover
      open={!!detail}
      onOpenChange={(open) => {
        if (!open) {
          closeDetail()
        }
      }}
    >
      <PopoverAnchor asChild>
        <div
          className={`${styles.chip} inline-flex touch-none cursor-grab data-[dragging]:opacity-50 max-w-full items-center rounded-full px-0.5 ${fieldTone[role].chip}`}
          data-field-role={role}
          {...drag}
        >
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                type='button'
                size='xs'
                variant='ghost'
                className={`${styles.trigger} h-6 min-w-0 max-w-60 shrink gap-1 rounded-full px-1.5 font-normal hover:bg-transparent dark:hover:bg-transparent`}
                onPointerDownCapture={(event) => {
                  if (event.button === 0) {
                    event.stopPropagation()
                  }
                }}
                onClick={() => setMenuOpen(true)}
                ref={trigger}
                title={filterSummary ? name + ' · ' + filterSummary : name}
                aria-description={filterSummary}
              >
                <FieldIcon field={field} role={role} />
                <span className='truncate'>{name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='start'
              collisionPadding={8}
              className={`${motion.surface} w-[min(14.5rem,calc(100vw-1rem))] overflow-y-auto rounded-lg border-border/80`}
              onCloseAutoFocus={(event) => {
                const next = pendingDetail.current
                if (next) {
                  event.preventDefault()
                  pendingDetail.current = undefined
                  if (next === 'filter') {
                    if (trigger.current) {
                      onFilters?.(trigger.current)
                    }
                  } else {
                    setDetail({ kind: next, id: ++nextDetailId.current })
                  }
                }
              }}
            >
              {menuOpen && (
                <BindingOptions
                  item={item}
                  role={role}
                  config={configRef.current}
                  field={field}
                  onSave={onSave}
                  onFilters={
                    onFilters &&
                    (() => {
                      pendingDetail.current = 'filter'
                    })
                  }
                  filterSummary={filterSummary}
                  onDetail={(kind) => {
                    pendingDetail.current = kind
                  }}
                />
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type='button'
            data-drag-action
            size='icon-sm'
            variant='ghost'
            className={`${styles.removeAction} mr-0.5 size-5 rounded-full text-muted-foreground`}
            title={t('sql_vq_remove', { name })}
            aria-label={t('sql_vq_remove', { name })}
            onClick={onRemove}
          >
            <X className='size-3' strokeWidth={1.5} />
          </Button>
        </div>
      </PopoverAnchor>
      {activeDetail && (
        <BindingDetail
          key={activeDetail.id}
          kind={activeDetail.kind}
          item={item}
          field={field}
          onSave={onSave}
          onClose={closeDetail}
          onClosed={(restoreFocus) => {
            setClosingDetail((current) => (current?.id === activeDetail.id ? undefined : current))
            if (restoreFocus && trigger.current?.isConnected) {
              trigger.current.focus()
            }
          }}
        />
      )}
    </Popover>
  )
})
