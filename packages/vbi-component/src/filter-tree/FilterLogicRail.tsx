import { memo } from 'react'

import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { logicTone } from './logicTone'
import type { FilterLogicOp } from './tree-model'

export interface FilterLogicRailProps {
  op: FilterLogicOp
  multi: boolean
  compact?: boolean
  groupId?: string
  onToggle: (groupId?: string) => void
  className?: string
}

export const FilterLogicRail = memo(function FilterLogicRail({
  op,
  multi,
  compact = false,
  groupId,
  onToggle,
  className,
}: FilterLogicRailProps) {
  const { t } = useTranslation()
  const tone = logicTone[op]
  const label = `${t(`sql_vq_match_${op}`)} · ${t('sql_vq_toggle_logic')}`

  return (
    <div
      data-slot='filter-logic-rail'
      data-op={op}
      className={cn(
        'relative flex w-11 shrink-0 justify-center select-none',
        multi ? 'items-center' : 'items-start pt-[4px]',
        className,
      )}
    >
      {multi && (
        <div
          aria-hidden='true'
          className={cn(
            'pointer-events-none absolute right-0 left-1/2 rounded-l-md border-y-[1.5px] border-l-[1.5px]',
            compact ? 'top-[14px] bottom-[14px]' : 'top-[15px] bottom-[15px]',
            tone.railLine,
          )}
        />
      )}
      <button
        type='button'
        data-slot='filter-logic-toggle'
        aria-label={label}
        title={label}
        onClick={() => onToggle(groupId)}
        className={cn(
          'relative z-10 inline-flex h-[22px] min-w-[38px] cursor-pointer items-center justify-center rounded-[5px] border px-1.5 font-mono text-[10.5px] font-semibold tracking-wider transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring/30',
          tone.railToggle,
          !multi && 'opacity-70',
        )}
      >
        {op.toUpperCase()}
      </button>
    </div>
  )
})
