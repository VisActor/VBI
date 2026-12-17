import { useRef } from 'react'

import { Popover, PopoverAnchor, PopoverContent } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import type { SourceField, VBIWhereGroup } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FieldList } from './FieldList'
import { FilterConditionMenu } from './FilterConditionMenu'
import { MeasureFilterMenu } from './MeasureFilterMenu'
import type { FilterEdit, FilterNode } from './filter-model'
import type { FilterRole, Measure } from './model'

export type FilterMenuTarget = { anchor: HTMLElement } & (
  | { kind: 'pick'; role: FilterRole }
  | { kind: 'condition'; edit: FilterEdit }
  | { kind: 'measure'; measure: Measure }
)

export function FilterMenu({
  menu,
  anchor,
  open,
  onClosed,
  fields,
  searchFilterValues,
  onPick,
  onClose,
  onSave,
  onSaveMeasure,
}: {
  menu: FilterMenuTarget
  anchor?: HTMLElement | null
  open: boolean
  onClosed: () => void
  fields: SourceField[]
  searchFilterValues?: SearchFilterValues
  onPick: (edit: FilterEdit) => void
  onClose: () => void
  onSave: (edit: FilterEdit, node: FilterNode) => void
  onSaveMeasure: (measure: Measure, group?: VBIWhereGroup) => void
}) {
  const { t } = useTranslation()
  const outside = useRef(false)
  const resolvedAnchor = anchor ?? menu.anchor
  const anchorRef = useRef<HTMLElement>(resolvedAnchor)
  anchorRef.current = resolvedAnchor
  const label =
    menu.kind === 'measure'
      ? t('sql_vq_measure_filter', { name: menu.measure.alias })
      : menu.kind === 'condition'
        ? `${t(`sql_vq_${menu.edit.role}`)} · ${menu.edit.field.name}`
        : t('sql_vq_add_to', { shelf: t(`sql_vq_${menu.role}`) })
  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
        }
      }}
    >
      <PopoverAnchor virtualRef={anchorRef} />
      <PopoverContent
        align='start'
        aria-label={label}
        collisionPadding={8}
        className='vbi-ce-scroll w-[min(19rem,calc(100vw-1rem))] max-h-(--radix-popover-content-available-height) overflow-y-auto p-0 [&>[data-slot=command]]:max-h-[min(20rem,var(--radix-popover-content-available-height))]'
        onInteractOutside={(event) => {
          const target = (event.detail?.originalEvent?.target ?? event.target) as Node | null
          if (target && (resolvedAnchor.contains(target) || menu.anchor.contains(target))) {
            event.preventDefault()
            return
          }
          outside.current = true
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!outside.current && menu.anchor.isConnected) {
            menu.anchor.focus()
          }
          onClosed()
        }}
      >
        {menu.kind === 'pick' && <FieldList fields={fields} onChoose={(field) => onPick({ role: menu.role, field })} />}
        {menu.kind === 'condition' && (
          <FilterConditionMenu
            key={menu.edit.item?.id ?? menu.edit.field.id}
            edit={menu.edit}
            searchFilterValues={searchFilterValues}
            onClose={onClose}
            onSave={(node) => onSave(menu.edit, node)}
          />
        )}
        {menu.kind === 'measure' && (
          <MeasureFilterMenu
            measure={menu.measure}
            fields={fields}
            searchFilterValues={searchFilterValues}
            onClose={onClose}
            onSave={(group) => onSaveMeasure(menu.measure, group)}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}
