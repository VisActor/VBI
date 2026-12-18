import type { FilterLogicOp } from './tree-model'

export const logicTone: Record<
  FilterLogicOp,
  {
    shelfToggle: string
    railLine: string
    railToggle: string
    groupBadge: string
    keyword: string
    keywordInverted: string
  }
> = {
  and: {
    shelfToggle:
      'bg-violet-500/[0.08] text-violet-600/90 hover:bg-violet-500/18 hover:text-violet-700 dark:bg-violet-400/16 dark:text-violet-300 dark:hover:bg-violet-400/28 dark:hover:text-violet-200',
    railLine: 'border-violet-400/35 dark:border-violet-400/35',
    railToggle:
      'border-violet-400/30 bg-[color-mix(in_oklab,var(--color-violet-500)_7%,var(--popover))] text-violet-600/85 hover:border-violet-400/60 hover:bg-[color-mix(in_oklab,var(--color-violet-500)_17%,var(--popover))] hover:text-violet-700 dark:border-violet-400/30 dark:bg-[color-mix(in_oklab,var(--color-violet-400)_14%,var(--popover))] dark:text-violet-300 dark:hover:border-violet-400/60 dark:hover:bg-[color-mix(in_oklab,var(--color-violet-400)_24%,var(--popover))] dark:hover:text-violet-200',
    groupBadge: 'bg-violet-500/[0.09] text-violet-600/85 dark:bg-violet-400/18 dark:text-violet-300',
    keyword: 'text-violet-600 dark:text-violet-300',
    keywordInverted: 'text-violet-300',
  },
  or: {
    shelfToggle:
      'bg-amber-500/12 text-amber-700 hover:bg-amber-500/22 hover:text-amber-800 dark:bg-amber-400/16 dark:text-amber-300 dark:hover:bg-amber-400/28 dark:hover:text-amber-200',
    railLine: 'border-amber-500/40 dark:border-amber-400/45',
    railToggle:
      'border-amber-500/35 bg-[color-mix(in_oklab,var(--color-amber-500)_10%,var(--popover))] text-amber-700 hover:border-amber-500/65 hover:bg-[color-mix(in_oklab,var(--color-amber-500)_20%,var(--popover))] hover:text-amber-800 dark:border-amber-400/35 dark:bg-[color-mix(in_oklab,var(--color-amber-400)_15%,var(--popover))] dark:text-amber-300 dark:hover:border-amber-400/65 dark:hover:bg-[color-mix(in_oklab,var(--color-amber-400)_25%,var(--popover))] dark:hover:text-amber-200',
    groupBadge: 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
    keyword: 'text-amber-700 dark:text-amber-300',
    keywordInverted: 'text-amber-300',
  },
}
