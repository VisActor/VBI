import type { FilterLogicOp } from './tree-model'

export const logicTone: Record<
  FilterLogicOp,
  {
    shelfToggle: string
    railLine: string
    railToggle: string
    groupChip: string
    groupBadge: string
    keyword: string
    keywordInverted: string
  }
> = {
  and: {
    shelfToggle:
      'bg-violet-500/[0.08] text-violet-600/90 hover:bg-violet-500/18 hover:text-violet-700 dark:bg-violet-400/12 dark:text-violet-300/90 dark:hover:bg-violet-400/24',
    railLine: 'border-violet-400/35 dark:border-violet-400/30',
    railToggle:
      'border-violet-400/30 bg-[color-mix(in_oklab,var(--color-violet-500)_7%,var(--popover))] text-violet-600/85 hover:border-violet-400/60 hover:bg-[color-mix(in_oklab,var(--color-violet-500)_17%,var(--popover))] dark:border-violet-400/25 dark:bg-[color-mix(in_oklab,var(--color-violet-400)_12%,var(--popover))] dark:text-violet-300/90 dark:hover:border-violet-400/55 dark:hover:bg-[color-mix(in_oklab,var(--color-violet-400)_22%,var(--popover))]',
    groupChip:
      'bg-violet-50/55 ring-1 ring-violet-400/25 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-violet-100/80 hover:ring-violet-400/45 dark:bg-violet-400/12 dark:ring-violet-400/22 dark:shadow-none dark:hover:bg-violet-400/24 dark:hover:ring-violet-400/40',
    groupBadge: 'bg-violet-500/[0.09] text-violet-600/85 dark:bg-violet-400/15 dark:text-violet-300/90',
    keyword: 'text-violet-600 dark:text-violet-300',
    keywordInverted: 'text-violet-300 dark:text-violet-600',
  },
  or: {
    shelfToggle:
      'bg-amber-500/12 text-amber-700 hover:bg-amber-500/22 hover:text-amber-800 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/28',
    railLine: 'border-amber-500/40 dark:border-amber-400/45',
    railToggle:
      'border-amber-500/35 bg-[color-mix(in_oklab,var(--color-amber-500)_10%,var(--popover))] text-amber-700 hover:border-amber-500/65 hover:bg-[color-mix(in_oklab,var(--color-amber-500)_20%,var(--popover))] dark:border-amber-400/35 dark:bg-[color-mix(in_oklab,var(--color-amber-400)_14%,var(--popover))] dark:text-amber-300 dark:hover:border-amber-400/65 dark:hover:bg-[color-mix(in_oklab,var(--color-amber-400)_24%,var(--popover))]',
    groupChip:
      'bg-amber-50/90 ring-1 ring-amber-500/25 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-amber-100 hover:ring-amber-500/45 dark:bg-amber-400/15 dark:ring-amber-400/25 dark:shadow-none dark:hover:bg-amber-400/26 dark:hover:ring-amber-400/42',
    groupBadge: 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
    keyword: 'text-amber-700 dark:text-amber-300',
    keywordInverted: 'text-amber-300 dark:text-amber-700',
  },
}
