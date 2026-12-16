import { isVBIWhereGroup } from '@visactor/vbi'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { useTranslation } from '../i18n'
import type { SourceField, VBIWhereGroup } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { EditorForm, IconAction, SelectControl } from './Controls'
import { FieldList } from './FieldList'
import { FilterConditionMenu } from './FilterConditionMenu'
import { filterLabel } from './filter-labels'
import { type FilterEdit, saveCondition } from './filter-model'
import type { Measure } from './model'

export function MeasureFilterMenu({
  measure,
  fields,
  searchFilterValues,
  onSave,
  onClose,
}: {
  measure: Measure
  fields: SourceField[]
  searchFilterValues?: SearchFilterValues
  onSave: (group?: VBIWhereGroup) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [group, setGroup] = useState<VBIWhereGroup>(
    measure.where ?? { id: 'where_' + measure.id, op: 'and', conditions: [] },
  )
  const [edit, setEdit] = useState<FilterEdit | 'pick'>()
  if (edit === 'pick') {
    return <FieldList autoFocus fields={fields} onChoose={(field) => setEdit({ field, role: 'whereFilter' })} />
  }
  if (edit) {
    return (
      <FilterConditionMenu
        searchFilterValues={searchFilterValues}
        edit={edit}
        onClose={() => setEdit(undefined)}
        onSave={(item) => {
          setGroup({
            ...group,
            conditions: saveCondition(group.conditions, edit, item as (typeof group.conditions)[number]),
          })
          setEdit(undefined)
        }}
      />
    )
  }
  return (
    <div className='grid gap-3 p-3'>
      <div role='heading' aria-level={3} className='text-[13px] font-medium text-foreground'>
        {t('sql_vq_measure_filter', { name: measure.alias })}
      </div>
      <div className='text-xs text-muted-foreground'>{t('sql_vq_measure_filter_help')}</div>
      {group.conditions.length > 1 && (
        <SelectControl
          label={t('sql_vq_join')}
          options={['and', 'or']}
          value={group.op}
          onChange={(op) => setGroup({ ...group, op })}
          describe={(v) => v.toUpperCase()}
        />
      )}
      <div className='grid gap-1'>
        {group.conditions.map((item) => {
          if (isVBIWhereGroup(item)) {
            return null
          }
          const field = fields.find((f) => f.id === item.field)
          if (!field) {
            return null
          }
          const name = filterLabel(item, field, t)
          return (
            <div key={item.id} className='flex min-w-0 items-center gap-1'>
              <Button
                variant='secondary'
                size='sm'
                className='min-w-0 flex-1 justify-start truncate'
                onClick={() => setEdit({ role: 'whereFilter', field, item })}
              >
                {name}
              </Button>
              <IconAction
                label={t('sql_vq_remove', { name })}
                onClick={() =>
                  setGroup({
                    ...group,
                    conditions: group.conditions.filter((n) => n.id !== item.id),
                  })
                }
              >
                <X />
              </IconAction>
            </div>
          )
        })}
        <Button type='button' variant='ghost' size='xs' className='w-fit' onClick={() => setEdit('pick')}>
          <Plus className='size-3.5' />
          {t('sql_vq_add_condition')}
        </Button>
      </div>
      <EditorForm onCancel={onClose} onSave={() => onSave(group.conditions.length ? group : undefined)} />
    </div>
  )
}
