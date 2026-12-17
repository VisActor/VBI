import {
  getSupportedAggregatesForFieldType,
  getSupportedDimensionEncodingsForChartType,
  getSupportedMeasureEncodingsForChartType,
} from '@visactor/vbi'
import {
  ArrowDownWideNarrow,
  CalendarDays,
  ChevronLeft,
  DecimalsArrowRight,
  ListFilter,
  PencilLine,
  Sigma,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '../components/ui/dropdown-menu'
import { useTranslation } from '../i18n'
import type { QueryConfig, SourceField } from '../query/model'
import type { BindingDetailKind } from './BindingDetail'
import motion from './menuMotion.module.css'
import { aggregates, type Binding, type BindingPatch, type Dimension, type Measure, type Role } from './model'

interface Setting {
  icon: LucideIcon
  label: string
  current: string
  choices?: { key: string; label: string; select: () => void }[]
  selected?: string
  open?: () => void
}

function choice<T extends string>(
  icon: LucideIcon,
  label: string,
  current: T,
  keys: readonly T[],
  describe: (key: T) => string,
  select: (value: T) => void,
): Setting {
  return {
    icon,
    label,
    current: describe(current),
    selected: current,
    choices: keys.map((key) => ({
      key,
      label: describe(key),
      select: () => select(key),
    })),
  }
}

const feedback = 'rounded-md'
const settingRow = `${feedback} min-h-8 gap-2 px-2 py-1 text-[13px]`

function ChoiceItems({ setting }: { setting: Setting }) {
  return (
    <DropdownMenuRadioGroup value={setting.selected}>
      {setting.choices?.map((option) => (
        <DropdownMenuRadioItem
          key={option.key}
          value={option.key}
          className={`${feedback} min-h-7 px-2 py-1 text-[13px]`}
          indicator={<DropdownMenuRadioItemIndicator className='size-3.5 text-primary' />}
          onSelect={option.select}
        >
          {option.label}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}

export function BindingOptions({
  item,
  role,
  field,
  config,
  onSave,
  onFilters,
  filterSummary,
  onDetail,
}: {
  item: Binding
  role: Role
  field: SourceField
  config: QueryConfig
  onSave: (patch: BindingPatch) => void
  onFilters?: () => void
  filterSummary?: string
  onDetail: (kind: BindingDetailKind) => void
}) {
  const { t } = useTranslation()
  const parent = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState<string>()
  const [openSubmenu, setOpenSubmenu] = useState('')
  const dwell = useRef<number | undefined>(undefined)
  const previous = useRef<string | undefined>(undefined)
  const settings: Setting[] = []
  const measure = role === 'measures' ? (item as Measure) : undefined
  const dimension = role === 'dimensions' ? (item as Dimension) : undefined
  const grouped = config.queryMode === 'aggregate'
  if (measure && grouped) {
    settings.push(
      choice(
        Sigma,
        t('sql_vq_aggregate'),
        measure.aggregate.func,
        aggregates(field),
        (key) => t(`sql_vq_agg_${key}`),
        (func) => {
          if (func === 'quantile') {
            onDetail('quantile')
          } else {
            onSave({ aggregate: { func } })
          }
        },
      ),
    )
  }
  const dimensionGrains = getSupportedAggregatesForFieldType(field.type).dimension
  if (dimension && grouped && dimensionGrains.length) {
    settings.push(
      choice(
        CalendarDays,
        t('sql_vq_grain'),
        dimension.aggregate?.func ?? 'raw',
        ['raw', ...dimensionGrains] as const,
        (key) => t(`sql_vq_grain_${key}`),
        (func) =>
          onSave({
            aggregate: func === 'raw' ? undefined : { func },
          }),
      ),
    )
  }
  const supported =
    role === 'dimensions'
      ? getSupportedDimensionEncodingsForChartType(config.chartType)
      : getSupportedMeasureEncodingsForChartType(config.chartType)
  if (supported.length) {
    settings.push(
      choice(
        Waypoints,
        t('sql_vq_encoding'),
        item.encoding ?? supported[0],
        supported,
        (key) => t(`sql_vq_channel_${key}`),
        (encoding) => onSave({ encoding }),
      ),
    )
  }
  settings.push(
    choice(
      ArrowDownWideNarrow,
      t('sql_vq_sort'),
      item.sort?.order ?? 'none',
      ['none', 'asc', 'desc'] as const,
      (key) => t(`sql_vq_sort_${key}`),
      (order) => onSave({ sort: order === 'none' ? undefined : { order } }),
    ),
  )
  if (onFilters) {
    settings.push({
      icon: ListFilter,
      label: t('sql_vq_measure_filter_menu'),
      current: filterSummary ?? '',
      open: onFilters,
    })
  }
  const displayStart = settings.length
  if (measure) {
    const format = measure.format && !measure.format.autoFormat ? (measure.format.type ?? 'number') : 'auto'
    settings.push({
      icon: DecimalsArrowRight,
      label: t('sql_vq_format'),
      current: t(`sql_vq_format_${format}`),
      open: () => onDetail('format'),
    })
  }
  settings.push({
    icon: PencilLine,
    label: t('rename'),
    current: item.alias,
    open: () => onDetail('rename'),
  })

  function openChoices(label: string) {
    cancelDwell()
    const bounds = parent.current?.closest('[role=menu]')?.getBoundingClientRect()
    if (bounds && Math.max(bounds.left, window.innerWidth - bounds.right) < 200) {
      setOpenSubmenu('')
      setPage(label)
    } else {
      setOpenSubmenu(label)
    }
  }
  function cancelDwell() {
    window.clearTimeout(dwell.current)
    dwell.current = undefined
  }
  useEffect(() => cancelDwell, [openSubmenu])

  function settleOnRow(event: PointerEvent<HTMLDivElement>, option: Setting) {
    cancelDwell()
    if (event.pointerType !== 'mouse' || !openSubmenu || openSubmenu === option.label) {
      return
    }
    const row = event.currentTarget
    dwell.current = window.setTimeout(() => {
      dwell.current = undefined
      if (!row.matches(':hover')) {
        return
      }
      row.focus({ preventScroll: true })
      if (option.choices) {
        openChoices(option.label)
      } else {
        setOpenSubmenu('')
      }
    }, 300)
  }

  const setting = settings.find((option) => option.label === page)
  useLayoutEffect(() => {
    if (previous.current !== page) {
      const target = page
        ? parent.current?.querySelector<HTMLElement>('[role=menuitemradio][data-state=checked]')
        : Array.from(parent.current?.querySelectorAll<HTMLElement>('[data-setting]') ?? []).find(
            (node) => node.dataset.setting === previous.current,
          )
      target?.focus()
      previous.current = page
    }
  }, [page])

  return (
    <div
      ref={parent}
      key={page}
      className={page === undefined ? undefined : motion.inlinePage}
      data-forward={page ? true : undefined}
      onKeyDownCapture={cancelDwell}
      onKeyDown={(event) => {
        if (page && event.key === 'ArrowLeft') {
          event.preventDefault()
          event.stopPropagation()
          setPage('')
        }
      }}
    >
      {setting?.choices ? (
        <>
          <DropdownMenuItem
            aria-label={t('sql_vq_back')}
            className={`${feedback} min-h-7 gap-1.5 px-2 py-1 text-xs font-medium text-muted-foreground`}
            onSelect={(event) => {
              event.preventDefault()
              setPage('')
            }}
          >
            <ChevronLeft className='size-3.5' />
            {setting.label}
          </DropdownMenuItem>
          <DropdownMenuSeparator className='mx-2' />
          <ChoiceItems setting={setting} />
        </>
      ) : (
        <>
          {settings.map((option, index) => {
            const summary = (
              <>
                <option.icon className='size-3.5 text-current opacity-65' strokeWidth={1.6} aria-hidden />
                <span className='shrink-0'>{option.label}</span>
                <span
                  className='ml-auto min-w-0 truncate text-right text-xs text-muted-foreground'
                  title={option.current || undefined}
                >
                  {option.current}
                </span>
              </>
            )
            if (!option.choices) {
              return (
                <Fragment key={option.label}>
                  {index === displayStart && <DropdownMenuSeparator className='mx-2' />}
                  <DropdownMenuItem
                    data-setting={option.label}
                    textValue={option.label}
                    className={`${settingRow} pr-7`}
                    aria-haspopup='dialog'
                    onSelect={option.open}
                    onPointerEnter={(event) => settleOnRow(event, option)}
                    onPointerLeave={cancelDwell}
                  >
                    {summary}
                  </DropdownMenuItem>
                </Fragment>
              )
            }
            return (
              <DropdownMenuSub
                key={option.label}
                open={openSubmenu === option.label}
                onOpenChange={(open) => {
                  if (open) {
                    openChoices(option.label)
                  } else {
                    setOpenSubmenu((current) => (current === option.label ? '' : current))
                  }
                }}
              >
                <DropdownMenuSubTrigger
                  onPointerEnter={(event) => settleOnRow(event, option)}
                  onPointerLeave={cancelDwell}
                  data-setting={option.label}
                  textValue={option.label}
                  className={`${settingRow} [&>svg:last-child]:ml-0 [&>svg:last-child]:size-3 [&>svg:last-child]:text-current [&>svg:last-child]:opacity-60`}
                >
                  {summary}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent
                    collisionPadding={8}
                    sideOffset={2}
                    alignOffset={-4}
                    onFocusOutside={(event) => {
                      const menu = parent.current?.closest('[role=menu]')
                      const target = event.detail.originalEvent.target
                      if (
                        (target === menu && menu instanceof HTMLElement && menu.matches(':hover')) ||
                        (target instanceof HTMLElement &&
                          target.matches('[data-setting][aria-haspopup=menu]') &&
                          parent.current?.contains(target) &&
                          target.matches(':hover'))
                      ) {
                        event.preventDefault()
                      }
                    }}
                    className={`${motion.flyout} w-48 min-w-0 max-w-(--radix-dropdown-menu-content-available-width) max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto overscroll-contain rounded-lg border-border/80`}
                  >
                    <ChoiceItems setting={option} />
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            )
          })}
        </>
      )}
    </div>
  )
}
