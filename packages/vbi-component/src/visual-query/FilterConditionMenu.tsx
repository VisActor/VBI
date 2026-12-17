import { useEffect, useMemo, useRef, useState } from 'react'

import { useTranslation } from '../i18n'
import type { SearchFilterValues } from '../query/protocol'
import { EditorForm, SelectControl, TextControl } from './Controls'
import { FilterMultiSelect } from './FilterMultiSelect'
import { FilterValues } from './FilterValues'
import {
  type FilterConditionDraft,
  initialFilterCondition,
  resolveFilterCondition,
  selectFilterOperator,
} from './filter-condition'
import { filterOperatorLabelKey } from './filter-labels'
import { type FilterEdit, type FilterNode, timeUnits } from './filter-model'
import { aggregates, bindingId } from './model'

const endpoints = ['from', 'to'] as const

export function FilterConditionMenu({
  edit,
  searchFilterValues,
  onClose,
  onSave,
}: {
  edit: FilterEdit
  searchFilterValues?: SearchFilterValues
  onClose: () => void
  onSave: (node: FilterNode) => void
}) {
  const { t } = useTranslation()
  const { item, field, role } = edit
  const having = role === 'havingFilter'
  const [draft, setDraft] = useState(() => initialFilterCondition(edit))
  const { aggregate, operator, raw, members, from, to } = draft
  const { kind, inputType, options, optionGroups, validAggregate, condition } = useMemo(
    () => resolveFilterCondition(edit, draft),
    [edit, draft],
  )
  const lookup = validAggregate ? searchFilterValues : undefined
  const [term, setTerm] = useState('')
  const [bound, setBound] = useState<(typeof endpoints)[number]>('from')
  function update(patch: Partial<FilterConditionDraft>) {
    setDraft((current) => ({ ...current, ...patch }))
  }
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const control =
      form.current?.querySelector<HTMLElement>('[data-slot="command-input"], input, textarea') ??
      form.current?.querySelector<HTMLElement>('[role="combobox"]')
    control?.focus({ preventScroll: true })
  }, [])
  function chooseValue(text: string) {
    if (kind === 'range') {
      update({ [bound]: inputType === 'date' ? text.slice(0, 10) : text })
      setBound(bound === 'from' ? 'to' : 'from')
      setTerm('')
    } else {
      update({ raw: text })
    }
  }
  return (
    <div className='grid gap-3 p-3'>
      <div
        role='heading'
        aria-level={3}
        className='truncate text-[13px] font-medium text-foreground'
        title={field.name}
      >
        {field.name}
      </div>
      <EditorForm
        ref={form}
        className='grid gap-2.5'
        onCancel={onClose}
        disabled={!condition}
        onSave={() => {
          if (condition) {
            onSave({ ...condition, id: item?.id ?? bindingId('f') } as FilterNode)
          }
        }}
      >
        {having && (
          <>
            <SelectControl
              label={t('sql_vq_aggregate')}
              value={aggregate.func}
              options={aggregates(field)}
              describe={(key) => t(`sql_vq_agg_${key}`)}
              onChange={(func) =>
                update({
                  aggregate: func === 'quantile' ? { func, quantile: 0.5 } : { func },
                })
              }
            />
            {aggregate.func === 'quantile' && (
              <TextControl
                label={t('sql_vq_quantile')}
                type='number'
                min={0}
                max={1}
                step='any'
                required
                value={Number.isFinite(aggregate.quantile) ? aggregate.quantile : ''}
                onChange={(e) =>
                  update({
                    aggregate: {
                      func: 'quantile',
                      quantile: e.target.valueAsNumber,
                    },
                  })
                }
              />
            )}
          </>
        )}
        <SelectControl
          label={t('sql_vq_operator')}
          value={operator}
          options={options}
          groups={optionGroups}
          describe={(key) => t(filterOperatorLabelKey(key, inputType))}
          onChange={(key) => setDraft((current) => selectFilterOperator(current, key))}
        />
        {kind === 'relative' && (
          <div className='grid grid-cols-2 gap-2'>
            <TextControl
              label={t(operator === 'current' ? 'sql_vq_offset' : 'sql_vq_intervals')}
              type='number'
              step={1}
              min={operator === 'current' ? undefined : 1}
              value={draft.amount}
              onChange={(e) => update({ amount: e.target.value })}
            />
            <SelectControl
              label={t('sql_vq_unit')}
              value={draft.unit}
              options={timeUnits}
              describe={(v) => t(`sql_vq_unit_${v}`)}
              onChange={(unit) => update({ unit })}
            />
          </div>
        )}
        {kind === 'range' && (
          <>
            <div className='grid grid-cols-2 gap-2'>
              {endpoints.map((key) => (
                <TextControl
                  key={key}
                  label={t(`sql_vq_${key}`)}
                  type={inputType}
                  step='any'
                  onFocus={() => setBound(key)}
                  value={draft[key]}
                  required
                  onChange={(event) => update({ [key]: event.target.value })}
                />
              ))}
            </div>
            {operator === 'range' && (
              <SelectControl
                label={t('sql_vq_end_boundary')}
                value={draft.inclusive}
                options={['[]', '[)']}
                describe={(key) => t(key === '[]' ? 'sql_vq_included' : 'sql_vq_excluded')}
                onChange={(inclusive) => update({ inclusive })}
              />
            )}
          </>
        )}
        {kind === 'list' && (
          <FilterMultiSelect
            fieldId={field.id}
            aggregate={having ? aggregate : undefined}
            searchFilterValues={lookup}
            numeric={inputType === 'number'}
            members={members}
            onChange={(values) => update({ members: values })}
          />
        )}
        {kind === 'scalar' && !lookup && (
          <TextControl
            label={t('sql_vq_value')}
            type={inputType}
            step='any'
            required
            value={raw}
            onChange={(e) => update({ raw: e.target.value })}
          />
        )}
        {lookup && (kind === 'range' || kind === 'scalar') && (
          <FilterValues
            fieldId={field.id}
            aggregate={having ? aggregate : undefined}
            searchFilterValues={lookup}
            search={kind === 'scalar' ? raw : term}
            onSearch={kind === 'scalar' ? (value) => update({ raw: value }) : setTerm}
            allowCustom={kind === 'scalar'}
            onChoose={chooseValue}
            selected={kind === 'range' ? [from, to].filter(Boolean) : raw ? [raw] : []}
          />
        )}
      </EditorForm>
    </div>
  )
}
