import { Check } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { Button } from '../components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../components/ui/command'
import { useTranslation } from '../i18n'
import {
  chartFamilies,
  chartFamilyNames as families,
  type ChartFamily,
  type ChartType,
  getChartFamily,
} from '../render/catalog'
import { chartIcons, familyIcons } from './chartIcons'

export default function ChartDirectory({
  value,
  onChoose,
}: {
  value: ChartType
  onChoose: (chart: ChartType) => void
}) {
  const family = getChartFamily(value) ?? 'comparison'
  const { t } = useTranslation()
  const prefix = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [search, setSearch] = useState('')
  const [highlight, setHighlight] = useState<string>(value)
  const [location, setLocation] = useState<ChartFamily>(family)
  const anchorOffset = useRef<number | undefined>(undefined)

  const alignFamily = useCallback(
    (key: ChartFamily) => {
      const group = document.getElementById(prefix + key)
      if (list.current && group) {
        list.current.scrollTop += group.getBoundingClientRect().top - list.current.getBoundingClientRect().top
        anchorOffset.current = list.current.scrollTop
        setLocation(key)
      }
    },
    [prefix],
  )

  const initialFamily = useRef(family)
  useEffect(() => {
    const frame = requestAnimationFrame(() => alignFamily(initialFamily.current))
    return () => cancelAnimationFrame(frame)
  }, [alignFamily])

  function jump(key: ChartFamily) {
    flushSync(() => setSearch(''))
    setHighlight(chartFamilies[key][0])
    input.current?.focus()
    requestAnimationFrame(() => alignFamily(key))
  }

  function syncLocation() {
    const container = list.current
    if (!container || search || container.scrollTop === anchorOffset.current) {
      return
    }
    anchorOffset.current = undefined
    const top = container.getBoundingClientRect().top + 2
    const group = families
      .slice()
      .reverse()
      .find((key) => {
        const element = document.getElementById(prefix + key)
        return element && element.getBoundingClientRect().top <= top
      })
    setLocation(group ?? families[0])
  }

  return (
    <Command
      label={t('sql_vq_chart_type')}
      loop
      value={highlight}
      onValueChange={setHighlight}
      filter={(_id, query, keywords) => {
        const term = query.trim().toLocaleLowerCase()
        const [name, familyName] = keywords?.map((label) => label.toLocaleLowerCase()) ?? []
        if (name === term) {
          return 1
        }
        if (name?.includes(term)) {
          return 0.9
        }
        return familyName?.includes(term) ? 0.7 : 0
      }}
      className='[&>[data-slot=command-input-wrapper]]:h-9 [&>[data-slot=command-input-wrapper]]:border-b [&>[data-slot=command-input-wrapper]>svg]:size-3.5 [&>[data-slot=command-input-wrapper]>svg]:stroke-[1.5]'
    >
      <CommandInput
        autoFocus
        ref={input}
        value={search}
        onValueChange={setSearch}
        aria-label={t('sql_vq_chart_type')}
        placeholder={t('sql_vq_chart_type')}
        className='h-9 text-[13px]'
      />
      <div className='grid min-h-0 grid-cols-[minmax(6rem,0.85fr)_minmax(0,1.65fr)] [--directory-height:min(22rem,max(min(13rem,50vh),calc(var(--radix-popover-content-available-height)-2.5rem)))]'>
        <nav
          aria-label={t('sql_vq_chart_type')}
          className='vbi-ce-scroll min-h-0 max-h-(--directory-height) overflow-y-auto border-r bg-muted/40 p-1'
        >
          {families.map((key) => {
            const FamilyIcon = familyIcons[key]
            const current = !search && location === key
            return (
              <Button
                key={key}
                type='button'
                variant='ghost'
                size='xs'
                aria-current={current ? 'location' : undefined}
                aria-controls={prefix + key}
                className='h-8 w-full justify-start gap-1.5 px-2 text-xs font-normal text-muted-foreground aria-[current=location]:bg-accent aria-[current=location]:font-medium aria-[current=location]:text-accent-foreground'
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.stopPropagation()
                  }
                }}
                onClick={() => jump(key)}
              >
                <FamilyIcon className='size-3.5 shrink-0' strokeWidth={1.5} />
                <span className='truncate'>{t(`sql_vq_family_${key}`)}</span>
              </Button>
            )
          })}
        </nav>
        <CommandList ref={list} onScroll={syncLocation} className='min-w-0 max-h-(--directory-height)'>
          <CommandEmpty className='p-3 text-xs text-muted-foreground'>{t('no_results_found')}</CommandEmpty>
          {families.map((key) => {
            const familyName = t(`sql_vq_family_${key}`)
            return (
              <CommandGroup
                key={key}
                className={
                  !search && key === families[families.length - 1]
                    ? 'min-h-[calc(var(--directory-height)+1rem)]'
                    : undefined
                }
                heading={<span id={prefix + key}>{familyName}</span>}
              >
                {chartFamilies[key].map((chart) => {
                  const name = t(`sql_vq_chart_${chart}`)
                  const ChartIcon = chartIcons[chart]
                  return (
                    <CommandItem
                      key={chart}
                      value={chart}
                      keywords={[name, familyName]}
                      aria-label={name}
                      onSelect={() => onChoose(chart)}
                      className='min-h-7 gap-2 px-2 py-1 text-[13px]'
                    >
                      <ChartIcon aria-hidden='true' className='size-3.5' strokeWidth={1.5} />
                      <span className='min-w-0 flex-1'>{name}</span>
                      {value === chart && <Check className='size-3 text-primary' strokeWidth={1.5} />}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )
          })}
        </CommandList>
      </div>
    </Command>
  )
}
