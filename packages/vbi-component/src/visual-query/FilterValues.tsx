import { Check } from 'lucide-react'
import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react'

import { Button } from '../components/ui/button'
import { Command, CommandInput, CommandItem, CommandList } from '../components/ui/command'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { VBIHavingFilter } from '../query/model'
import type { FilterValue, SearchFilterValues } from '../query/protocol'

const MAX_SYNC_CACHE = 64
const syncValueCache = new WeakMap<SearchFilterValues, Map<string, FilterValue[]>>()

function getSyncCacheKey(fieldId: string, aggregateFunc?: string, aggregateQuantile?: number, search = '') {
  return `${fieldId}\0${aggregateFunc ?? ''}\0${aggregateQuantile ?? ''}\0${search}`
}

function readSyncCache(lookup: SearchFilterValues | undefined, key: string): FilterValue[] | undefined {
  if (!lookup) return undefined
  return syncValueCache.get(lookup)?.get(key)
}

function writeSyncCache(lookup: SearchFilterValues, key: string, values: FilterValue[]) {
  let map = syncValueCache.get(lookup)
  if (!map) {
    map = new Map()
    syncValueCache.set(lookup, map)
  }
  if (map.has(key)) {
    map.delete(key)
  } else if (map.size >= MAX_SYNC_CACHE) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) {
      map.delete(oldest)
    }
  }
  map.set(key, values)
}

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

export const FilterValueOptions = memo(function FilterValueOptions({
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
  const aggregateFunc = aggregate?.func
  const aggregateQuantile = aggregate && 'quantile' in aggregate ? aggregate.quantile : undefined
  const cacheKey = getSyncCacheKey(fieldId, aggregateFunc, aggregateQuantile, search)
  const request = useMemo(
    () => ({ fieldId, aggregate, search }),
    // Use primitive aggregate keys so structurally equal aggregate objects don't trigger redundant fetches
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fieldId, aggregateFunc, aggregateQuantile, search],
  )
  const [response, setResponse] = useState<
    | {
        request: typeof request
        lookup: SearchFilterValues
        values: FilterValue[] | null
      }
    | undefined
  >(() => {
    const cached = !selectedOnly ? readSyncCache(searchFilterValues, cacheKey) : undefined
    return cached && searchFilterValues ? { request, lookup: searchFilterValues, values: cached } : undefined
  })
  useEffect(() => {
    if (selectedOnly || !searchFilterValues) {
      return
    }
    const cached = readSyncCache(searchFilterValues, cacheKey)
    if (cached && retry === 0) {
      setResponse((prev) =>
        prev?.request === request && prev.lookup === searchFilterValues && prev.values === cached
          ? prev
          : { request, lookup: searchFilterValues, values: cached },
      )
      return
    }
    const controller = new AbortController()
    const run = async () => {
      try {
        const values = await searchFilterValues(request, controller.signal)
        if (!controller.signal.aborted) {
          writeSyncCache(searchFilterValues, cacheKey, values)
          setResponse({ request, lookup: searchFilterValues, values })
        }
      } catch {
        if (!controller.signal.aborted) {
          setResponse({ request, lookup: searchFilterValues, values: null })
        }
      }
    }
    if (!request.search) {
      void run()
      return () => controller.abort()
    }
    const timer = window.setTimeout(() => void run(), 150)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [cacheKey, request, retry, searchFilterValues, selectedOnly])
  const cachedSync = !selectedOnly && retry === 0 ? readSyncCache(searchFilterValues, cacheKey) : undefined
  const exactMatch = Boolean(cachedSync) || (response?.request === request && response.lookup === searchFilterValues)
  const staleMatch = response?.request.fieldId === request.fieldId && response.values !== null
  const loading = !selectedOnly && Boolean(searchFilterValues) && !exactMatch
  const deferredSearch = useDeferredValue(search)
  const values = selectedOnly
    ? selected.filter((value) => value.toLowerCase().includes(deferredSearch.toLowerCase()))
    : cachedSync
      ? cachedSync
      : exactMatch
        ? response!.values
        : staleMatch
          ? response.values
          : undefined
  const label = t('sql_vq_search_values')
  return (
    <CommandList
      aria-label={selectedOnly ? t('sql_vq_search_selected') : label}
      aria-busy={loading}
      aria-multiselectable={multiple || undefined}
      className={cn('vbi-ce-scroll max-h-48 overflow-y-auto p-1', !multiple && 'border-t')}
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
})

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
