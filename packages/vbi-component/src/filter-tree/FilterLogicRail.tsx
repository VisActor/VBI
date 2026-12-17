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
      data-rail-mode={multi ? 'multi' : 'single'}
      className={cn(
        'relative flex w-12 shrink-0 items-center select-none',
        multi ? 'justify-center' : 'justify-start',
        className,
      )}
    >
      {multi ? (
        <div
          aria-hidden='true'
          data-slot='filter-logic-bracket'
          className={cn(
            'pointer-events-none absolute right-0 left-1/2 rounded-l-md border-y-[1.5px] border-l-[1.5px]',
            compact ? 'top-[14px] bottom-[14px]' : 'top-[15px] bottom-[15px]',
            tone.railLine,
          )}
        />
      ) : (
        <>
          <div
            aria-hidden='true'
            className={cn(
              'pointer-events-none absolute top-1/2 left-[34px] w-[6px] -translate-y-1/2 border-t-[1.5px]',
              tone.railLine,
            )}
          />
          <div
            aria-hidden='true'
            data-slot='filter-logic-bracket'
            className={cn(
              'pointer-events-none absolute top-[3px] right-0 bottom-[3px] left-[40px] rounded-l-[4px] border-y-[1.5px] border-l-[1.5px]',
              tone.railLine,
            )}
          />
        </>
      )}
      <button
        type='button'
        data-slot='filter-logic-toggle'
        aria-label={label}
        title={label}
        onClick={() => onToggle(groupId)}
        className={cn(
          'relative z-10 inline-flex h-[22px] cursor-pointer items-center justify-center rounded-[5px] border px-1.5 font-mono text-[10.5px] font-semibold tracking-wider transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring/30',
          multi ? 'min-w-[38px]' : 'w-[34px] px-1',
          tone.railToggle,
        )}
      >
        {op.toUpperCase()}
      </button>
    </div>
  )
})
