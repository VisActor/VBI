import { Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '../components/ui/button'
import { Command, CommandInput, CommandItem, CommandList } from '../components/ui/command'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { VBIHavingFilter } from '../query/model'
import type { FilterValue, SearchFilterValues } from '../query/protocol'

interface FilterValueOptionsProps {
  fieldId: string
  aggregate?: VBIHavingFilter['aggregate']
  searchFilterValues?: SearchFilterValues
  selectedOnly?: boolean
  multiple?: boolean
  isInvalid?: (text: string) => boolean
  search: string
  selected: readonly string[]
  onChoose: (value: string) => void
}

export function FilterValueOptions({
  fieldId,
  aggregate,
  searchFilterValues,
  search,
  selected,
  selectedOnly,
  multiple,
  isInvalid,
  onChoose,
}: FilterValueOptionsProps) {
  const { t } = useTranslation()
  const [retry, setRetry] = useState(0)
  const request = useMemo(() => ({ fieldId, aggregate, search }), [fieldId, aggregate, search])
  const [response, setResponse] = useState<{
    request: typeof request
    lookup: SearchFilterValues
    values: FilterValue[] | null
  }>()
  useEffect(() => {
    if (selectedOnly || !searchFilterValues) {
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(
      async () => {
        try {
          const values = await searchFilterValues(request, controller.signal)
          if (!controller.signal.aborted) {
            setResponse({ request, lookup: searchFilterValues, values })
          }
        } catch {
          if (!controller.signal.aborted) {
            setResponse({ request, lookup: searchFilterValues, values: null })
          }
        }
      },
      request.search ? 150 : 0,
    )
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [request, retry, searchFilterValues, selectedOnly])
  const values = selectedOnly
    ? selected.filter((value) => value.toLowerCase().includes(search.toLowerCase()))
    : response?.request === request && response.lookup === searchFilterValues
      ? response.values
      : undefined
  const label = t('sql_vq_search_values')
  return (
    <CommandList
      aria-label={selectedOnly ? t('sql_vq_search_selected') : label}
      aria-busy={values === undefined}
      aria-multiselectable={multiple || undefined}
      className={cn('max-h-40 overflow-y-auto p-1', !multiple && 'border-t')}
    >
      {values?.map((value) => {
        const text = String(value)
        const checked = selected.includes(text)
        return (
          <CommandItem
            key={JSON.stringify(value)}
            value={JSON.stringify(value)}
            aria-label={text}
            aria-checked={multiple ? checked : undefined}
            onSelect={() => onChoose(text)}
            className='min-h-7 py-1 text-[13px]'
          >
            {multiple && (
              <span
                aria-hidden
                className={cn(
                  'flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border border-input',
                  checked && 'border-primary bg-primary text-primary-foreground',
                )}
              >
                {checked && <Check className='size-3 text-primary-foreground' />}
              </span>
            )}
            <span
              className={cn(
                'min-w-0',
                multiple ? 'break-all whitespace-pre-wrap leading-4' : 'truncate whitespace-pre',
                multiple && !selectedOnly && 'line-clamp-2',
                isInvalid?.(text) && 'text-destructive',
              )}
              title={text}
            >
              {text}
            </span>
            {!multiple && checked && <Check className='ml-auto size-3 text-primary' aria-hidden />}
          </CommandItem>
        )
      })}
      {!values?.length && (
        <div role='status' className='flex min-h-7 items-center gap-2 px-2 text-xs text-muted-foreground'>
          {values === undefined
            ? t('loading')
            : values === null
              ? t('sql_vq_value_search_failed')
              : t('sql_vq_no_values')}
          {values === null && (
            <Button
              type='button'
              size='xs'
              variant='ghost'
              onClick={() => {
                setResponse(undefined)
                setRetry((n) => n + 1)
              }}
            >
              {t('retry')}
            </Button>
          )}
        </div>
      )}
    </CommandList>
  )
}

export function FilterValues({
  onSearch,
  allowCustom,
  ...props
}: FilterValueOptionsProps & {
  onSearch: (value: string) => void
  allowCustom?: boolean
}) {
  const { t } = useTranslation()
  const label = t('sql_vq_search_values')
  return (
    <Command
      label={label}
      shouldFilter={false}
      className='h-auto rounded-md border [&>[data-slot=command-input-wrapper]]:h-8 [&>[data-slot=command-input-wrapper]]:px-2 [&>[data-slot=command-input-wrapper]>svg]:size-3.5'
    >
      <CommandInput
        aria-label={label}
        placeholder={allowCustom ? t('sql_vq_search_enter_value') : label}
        className='h-8 py-1 text-[13px]'
        value={props.search}
        onValueChange={onSearch}
      />
      <FilterValueOptions {...props} />
    </Command>
  )
}
