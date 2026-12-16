import { memo } from 'react'

import { Button } from '../components/ui/button'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { logicTone } from '../filter-tree/logicTone'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { VBIWhereGroup } from '../query/model'

export const FilterLogicMenu = memo(function FilterLogicMenu({
  label,
  value,
  onChange,
}: {
  label: string
  value: VBIWhereGroup['op']
  onChange: (op: VBIWhereGroup['op']) => void
}) {
  const { t } = useTranslation()
  const isOr = value === 'or'
  const tooltip = `${t(`sql_vq_match_${value}`)} · ${t('sql_vq_toggle_logic')}`
  const ariaLabel = `${label} · ${tooltip}`

  return (
    <SimpleTooltip content={tooltip} side='top'>
      <Button
        type='button'
        variant='ghost'
        size='xs'
        data-slot='shelf-logic-toggle'
        aria-label={ariaLabel}
        onClick={() => onChange(isOr ? 'and' : 'or')}
        className={cn(
          'h-6 min-w-[38px] rounded-[5px] px-1.5 font-mono text-[11px] font-semibold tracking-wider transition-colors',
          logicTone[value].shelfToggle,
        )}
      >
        {value.toUpperCase()}
      </Button>
    </SimpleTooltip>
  )
})
