import { ChevronDown } from 'lucide-react'

import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { useTranslation } from '../i18n'
import type { VBIWhereGroup } from '../query/model'
import motion from './menuMotion.module.css'

export function FilterLogicMenu({
  label,
  value,
  onChange,
}: {
  label: string
  value: VBIWhereGroup['op']
  onChange: (op: VBIWhereGroup['op']) => void
}) {
  const { t } = useTranslation()
  const current = `${label} · ${t(`sql_vq_match_${value}`)}`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          aria-label={current}
          title={current}
          className='h-6 gap-0.5 px-1.5 text-xs font-medium text-muted-foreground'
        >
          {value.toUpperCase()}
          <ChevronDown className='size-3' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className={motion.surface}>
        <DropdownMenuRadioGroup value={value} aria-label={label}>
          {(['and', 'or'] as const).map((op) => (
            <DropdownMenuRadioItem
              key={op}
              value={op}
              indicator={<DropdownMenuRadioItemIndicator className='text-primary' />}
              onSelect={() => {
                if (op !== value) {
                  onChange(op)
                }
              }}
            >
              {t(`sql_vq_match_${op}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
