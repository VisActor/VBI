import { X } from 'lucide-react'
import { lazy, Suspense, useMemo, useRef, useState, type FocusEvent, type PointerEvent } from 'react'

import type { EditChart } from '../chartEditing'
import { Button } from '../components/ui/button'
import { useTranslation } from '../i18n'
import type { QueryConfig, SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { BindingMenu } from './BindingMenu'
import { FieldIcon, fieldTone } from './FieldIcon'
import { FilterLogicMenu } from './FilterLogicMenu'
import type { FilterMenuTarget } from './FilterMenu'
import { Shelf } from './Shelf'
import { DraggableField } from './fieldDrag'
import { filterLabel } from './filter-labels'
import { filterEditForDrop, filterValueScope, moveFilter, saveFilter, setFilterLogic } from './filter-model'
import { type FilterRole, type Measure, putBinding, type Role, updateBinding, withoutBinding } from './model'
import styles from './shelfChip.module.css'

const FilterMenu = lazy(async () => ({
  default: (await import('./FilterMenu')).FilterMenu,
}))

function updateChipRoom(event: FocusEvent | PointerEvent) {
  const chip = (event.target as HTMLElement).closest<HTMLElement>(`.${styles.chip}`)
  const row = chip?.parentElement
  if (!chip || !row || (event.relatedTarget instanceof Node && chip.contains(event.relatedTarget))) {
    return
  }
  if (event.type === 'pointerout' || event.type === 'blur') {
    const stillActive = event.type === 'pointerout' ? ':has(:focus-visible)' : ':hover'
    if (!chip.matches(stillActive)) {
      chip.style.removeProperty('--chip-row-room')
    }
    return
  }
  if ('buttons' in event && (event.pointerType === 'touch' || event.buttons !== 0)) {
    return
  }
  const rowEnd = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight)
  chip.style.setProperty('--chip-row-room', `${Math.max(0, rowEnd - chip.getBoundingClientRect().left)}px`)
}

interface Props {
  fields: SourceField[]
  config: QueryConfig
  onChange: (edit: EditChart) => void
  searchFilterValues?: SearchFilterValues
}

export function QueryShelves({ fields, config, onChange, searchFilterValues }: Props) {
  const { t } = useTranslation()
  const [menu, setMenu] = useState<FilterMenuTarget & { id: number; closing?: true }>()
  const nextMenuId = useRef(0)
  function openFilterMenu(target: FilterMenuTarget) {
    setMenu({ ...target, id: ++nextMenuId.current })
  }
  const closeFilterMenu = () =>
    setMenu((current) => (current && current.id === menu?.id ? { ...current, closing: true } : current))
  const finishFilterMenu = () =>
    setMenu((current) => (current?.closing && current.id === menu?.id ? undefined : current))
  const searchMenuValues = useMemo<SearchFilterValues | undefined>(() => {
    if (!searchFilterValues || menu?.kind !== 'condition') {
      return searchFilterValues
    }
    const scope = filterValueScope(config, menu.edit)
    return scope ? (request, signal) => searchFilterValues({ ...request, scope }, signal) : searchFilterValues
  }, [config, menu, searchFilterValues])
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  function shelf(role: Role) {
    return (
      <Shelf
        key={role}
        role={role}
        label={t(`sql_vq_${role}`)}
        addLabel={t(`sql_vq_add_${role}`)}
        fields={fields}
        onAdd={(f) => onChange((current) => putBinding(current, f, role))}
        onDrop={(source, before) => {
          const field = fieldsById.get(source.fieldId)
          if (field) {
            onChange((current) => putBinding(current, field, role, { source, before }))
          }
        }}
      >
        {config[role].map((node) => {
          const field = fieldsById.get(node.field)
          if (!field) {
            return null
          }
          return (
            <BindingMenu
              key={node.id}
              item={node}
              role={role}
              field={field}
              config={config}
              onSave={(patch) => onChange((current) => updateBinding(current, role, node.id, patch))}
              onFilters={
                role === 'measures'
                  ? (anchor) =>
                      openFilterMenu({
                        kind: 'measure',
                        measure: node as Measure,
                        anchor,
                      })
                  : undefined
              }
              onRemove={() => onChange((current) => withoutBinding(current, role, node.id))}
            />
          )
        })}
      </Shelf>
    )
  }

  function filters(role: FilterRole) {
    const group = config[role]
    return (
      <Shelf
        key={role}
        role={role}
        label={t(`sql_vq_${role}`)}
        addLabel={t('sql_vq_add_filter')}
        fields={fields}
        onPick={(anchor) => openFilterMenu({ kind: 'pick', role, anchor })}
        onDrop={(source, before, anchor) => {
          const { bindingId } = source
          if (source.from === role && bindingId) {
            onChange((current) => moveFilter(current, role, bindingId, before))
            return
          }
          const field = fieldsById.get(source.fieldId)
          if (field && source.from !== role) {
            openFilterMenu({
              kind: 'condition',
              edit: filterEditForDrop(config, role, field, source, before),
              anchor,
            })
          }
        }}
      >
        <FilterLogicMenu
          label={t(`sql_vq_${role}`)}
          value={group.op}
          onChange={(op) => onChange((current) => setFilterLogic(current, role, op))}
        />
        {group.conditions.map((node) => {
          if ('conditions' in node) {
            return null
          }
          const field = fieldsById.get(node.field)
          if (!field) {
            return null
          }
          const name = filterLabel(node, field, t)
          return (
            <DraggableField
              key={node.id}
              source={{ from: role, bindingId: node.id, fieldId: field.id }}
              label={name}
              className={`${styles.chip} inline-flex max-w-full items-center rounded-full bg-muted px-0.5`}
            >
              <Button
                type='button'
                size='xs'
                variant='ghost'
                className={`${styles.trigger} h-6 min-w-0 max-w-64 shrink gap-1 rounded-full px-1.5 font-normal`}
                title={name}
                aria-haspopup='dialog'
                onClick={(event) =>
                  openFilterMenu({
                    kind: 'condition',
                    edit: { role, field, item: node },
                    anchor: event.currentTarget,
                  })
                }
              >
                <FieldIcon field={field} role={role === 'havingFilter' ? 'measures' : undefined} />
                <span className='truncate'>{name}</span>
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className={`${styles.removeAction} size-5 rounded-full text-muted-foreground`}
                data-drag-action
                aria-label={t('sql_vq_remove', { name })}
                onClick={() => onChange((current) => withoutBinding(current, role, node.id))}
              >
                <X className='size-3' strokeWidth={1.5} />
              </Button>
            </DraggableField>
          )
        })}
      </Shelf>
    )
  }

  return (
    <div
      className='min-w-0'
      onPointerOverCapture={updateChipRoom}
      onPointerOutCapture={updateChipRoom}
      onFocusCapture={updateChipRoom}
      onBlurCapture={updateChipRoom}
    >
      {shelf('dimensions')}
      {shelf('measures')}
      {filters('whereFilter')}
      {config.queryMode === 'aggregate' && filters('havingFilter')}
      {config.calculations.length > 0 && (
        <div className='flex flex-wrap items-center gap-1 py-1'>
          {config.calculations.map((node) => (
            <div
              key={node.id}
              className={`${styles.chip} ${styles.calculation} inline-flex max-w-full items-center gap-1 rounded-full pl-2 pr-0.5 text-xs ${fieldTone.measures.chip}`}
            >
              <span aria-hidden='true' className={`font-serif italic ${fieldTone.measures.ink}`}>
                ƒx
              </span>
              <span className='truncate' title={node.alias}>
                {node.alias}
              </span>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className={`${styles.removeAction} size-5 rounded-full text-muted-foreground`}
                aria-label={t('sql_vq_remove', { name: node.alias })}
                onClick={() => onChange((current) => withoutBinding(current, 'calculations', node.id))}
              >
                <X className='size-3' strokeWidth={1.5} />
              </Button>
            </div>
          ))}
        </div>
      )}
      <Suspense
        fallback={
          <span role='status' className='px-3 text-xs text-muted-foreground'>
            {t('sql_vq_preparing')}
          </span>
        }
      >
        {menu && (
          <FilterMenu
            key={menu.id}
            menu={menu}
            open={!menu.closing}
            onClosed={finishFilterMenu}
            fields={fields}
            searchFilterValues={searchMenuValues}
            onPick={(edit) =>
              setMenu({
                kind: 'condition',
                id: menu.id,
                anchor: menu.anchor,
                edit,
              })
            }
            onClose={closeFilterMenu}
            onSave={(edit, node) => {
              onChange((current) => saveFilter(current, edit, node))
              closeFilterMenu()
            }}
            onSaveMeasure={(measure, where) => {
              onChange((current) => updateBinding(current, 'measures', measure.id, { where }))
              closeFilterMenu()
            }}
          />
        )}
      </Suspense>
    </div>
  )
}
