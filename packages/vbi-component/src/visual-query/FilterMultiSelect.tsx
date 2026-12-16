import { Plus } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import { Button } from '../components/ui/button'
import { Command, CommandInput } from '../components/ui/command'
import { useTranslation } from '../i18n'
import type { VBIHavingFilter } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FilterValueOptions } from './FilterValues'
import { isFilterNumber } from './filter-model'

export function FilterMultiSelect({
  members,
  numeric,
  onChange,
  fieldId,
  aggregate,
  searchFilterValues,
}: {
  members: string[]
  numeric: boolean
  onChange: (members: string[]) => void
  fieldId: string
  aggregate?: VBIHavingFilter['aggregate']
  searchFilterValues?: SearchFilterValues
}) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const navigating = useRef(false)
  const [draft, setDraft] = useState('')
  const [selectedOnly, setSelectedOnly] = useState(false)
  const errorId = useId()
  const invalidDraft = !selectedOnly && numeric && draft !== '' && !isFilterNumber(draft)
  const invalid = numeric && members.some((v) => !isFilterNumber(v))
  const label = t('sql_vq_values')
  function search(text: string) {
    navigating.current = false
    setDraft(text)
  }
  function normalize(text: string) {
    return numeric && isFilterNumber(text) ? String(Number(text)) : text
  }
  function add(values: string[]) {
    const next = [...new Set([...members, ...values.filter((v) => v !== '').map(normalize)])]
    onChange(next)
    if (numeric && next.some((v) => !isFilterNumber(v))) {
      setSelectedOnly(true)
    }
    search('')
    input.current?.focus()
  }
  function toggle(text: string) {
    const value = normalize(text)
    onChange(members.includes(value) ? members.filter((v) => v !== value) : [...members, value])
    navigating.current = false
    input.current?.focus()
  }
  function showSelected(next: boolean) {
    setSelectedOnly(next)
    search('')
    input.current?.focus()
  }
  const canAdd = draft !== '' && !invalidDraft && !members.includes(normalize(draft))
  return (
    <div className='grid min-w-0 gap-1.5'>
      <div className='flex min-w-0 items-center justify-between gap-2'>
        <span className='text-xs text-muted-foreground'>{label}</span>
        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant={selectedOnly ? 'secondary' : 'ghost'}
            size='xs'
            className='h-6 px-1.5 text-xs tabular-nums'
            aria-pressed={selectedOnly}
            disabled={!members.length && !selectedOnly}
            onClick={() => showSelected(!selectedOnly)}
          >
            {t('sql_vq_selected_count', { count: members.length })}
          </Button>
          {members.length > 0 && (
            <Button
              type='button'
              variant='ghost'
              size='xs'
              className='h-6 px-1.5 text-xs text-muted-foreground'
              onClick={() => {
                onChange([])
                showSelected(false)
              }}
            >
              {t('clear')}
            </Button>
          )}
        </div>
      </div>
      <Command label={label} shouldFilter={false} className='h-auto min-w-0 rounded-md border'>
        <div className='flex min-w-0 items-center border-b pr-1 [&>[data-slot=command-input-wrapper]]:h-8 [&>[data-slot=command-input-wrapper]]:min-w-0 [&>[data-slot=command-input-wrapper]]:flex-1 [&>[data-slot=command-input-wrapper]]:border-0 [&>[data-slot=command-input-wrapper]]:px-2 [&>[data-slot=command-input-wrapper]>svg]:size-3.5'>
          <CommandInput
            ref={input}
            aria-label={label}
            aria-invalid={invalidDraft || undefined}
            aria-describedby={invalid || invalidDraft ? errorId : undefined}
            placeholder={t(selectedOnly ? 'sql_vq_search_selected' : 'sql_vq_search_enter_value')}
            value={draft}
            className='h-8 min-w-0 py-1 text-[13px]'
            onValueChange={search}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) {
                event.stopPropagation()
                return
              }
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                const list = event.currentTarget.getAttribute('aria-controls')
                navigating.current = Boolean(list && document.getElementById(list)?.querySelector('[role="option"]'))
              } else if (event.key === 'Enter' && draft && !navigating.current && !selectedOnly) {
                event.preventDefault()
                if (!invalidDraft) {
                  add([draft])
                }
              }
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData('text/plain')
              if (/[\r\n]/.test(text)) {
                event.preventDefault()
                const { selectionStart, selectionEnd } = event.currentTarget
                add(
                  (draft.slice(0, selectionStart ?? 0) + text + draft.slice(selectionEnd ?? draft.length)).split(
                    /\r\n|[\r\n]/,
                  ),
                )
              }
            }}
          />
          {!selectedOnly && canAdd && (
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              className='size-6 shrink-0'
              aria-label={t('sql_vq_add_value', { value: draft })}
              title={t('sql_vq_add_value', { value: draft })}
              onKeyDown={(e) => e.stopPropagation()}
              onClick={() => add([draft])}
            >
              <Plus className='size-3.5' />
            </Button>
          )}
        </div>
        <FilterValueOptions
          fieldId={fieldId}
          aggregate={aggregate}
          search={draft}
          searchFilterValues={searchFilterValues}
          selected={members}
          selectedOnly={selectedOnly || !searchFilterValues}
          multiple
          isInvalid={numeric ? (value) => !isFilterNumber(value) : undefined}
          onChoose={toggle}
        />
      </Command>
      {(invalid || invalidDraft) && (
        <span role='status' id={errorId} className='text-xs text-destructive'>
          {t('sql_vq_number_tag_error')}
        </span>
      )}
    </div>
  )
}
