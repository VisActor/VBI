import { Globe } from 'lucide-react'
import { memo } from 'react'

import motion from '../visual-query/menuMotion.module.css'
import { type ChartEditorLocale, LOCALE_LABELS, SUPPORTED_LOCALES, useTranslation } from '../i18n'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

export const LocaleSwitcher = memo(function LocaleSwitcher({
  value,
  onChange,
  supportedLocales = SUPPORTED_LOCALES,
}: {
  value: ChartEditorLocale
  onChange: (locale: ChartEditorLocale) => void
  supportedLocales?: readonly ChartEditorLocale[]
}) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          aria-label={t('sql_vq_language')}
          title={t('sql_vq_language')}
          data-testid='locale-switcher'
          className='h-7 gap-1 px-2 text-xs font-normal text-muted-foreground hover:text-foreground'
        >
          <Globe className='size-3.5 stroke-[1.5]' />
          <span className='max-w-20 truncate'>{LOCALE_LABELS[value]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' collisionPadding={8} className={motion.surface}>
        <DropdownMenuRadioGroup value={value} aria-label={t('sql_vq_language')}>
          {supportedLocales.map((loc) => (
            <DropdownMenuRadioItem
              key={loc}
              value={loc}
              className='min-h-7 py-1 text-[13px]'
              indicator={<DropdownMenuRadioItemIndicator className='text-primary' />}
              onSelect={() => onChange(loc)}
            >
              {LOCALE_LABELS[loc]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
