import { Check, Moon, Palette, Sun } from 'lucide-react'
import { memo } from 'react'

import motion from '../visual-query/menuMotion.module.css'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import {
  SHADCN_PRESET_META,
  SHADCN_RADIUS_OPTIONS,
  SHADCN_THEME_PRESETS,
  type ShadcnRadius,
  type ShadcnThemePreset,
  type ThemeMode,
} from '../theme/shadcnThemes'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Separator } from './ui/separator'
import { Switch } from './ui/switch'

interface ThemeCustomizerProps {
  mode: ThemeMode
  preset: ShadcnThemePreset
  radius: ShadcnRadius
  syncChart: boolean
  showModeToggle?: boolean
  onModeChange: (mode: ThemeMode) => void
  onPresetChange: (preset: ShadcnThemePreset) => void
  onRadiusChange: (radius: ShadcnRadius) => void
  onSyncChartChange: (sync: boolean) => void
}

export const ThemeCustomizer = memo(function ThemeCustomizer({
  mode,
  preset,
  radius,
  syncChart,
  showModeToggle = true,
  onModeChange,
  onPresetChange,
  onRadiusChange,
  onSyncChartChange,
}: ThemeCustomizerProps) {
  const { t } = useTranslation()
  const currentMeta = SHADCN_PRESET_META[preset]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          aria-label={t('sql_vq_theme')}
          title={t('sql_vq_theme')}
          data-testid='shadcn-theme-trigger'
          className='h-7 gap-1.5 px-2 text-xs font-normal text-muted-foreground hover:text-foreground'
        >
          <span
            aria-hidden
            className='size-2.5 shrink-0 rounded-full ring-1 ring-foreground/20'
            style={{ backgroundColor: currentMeta.swatch }}
          />
          <Palette className='size-3.5 stroke-[1.5]' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='end'
        collisionPadding={8}
        aria-label={t('sql_vq_theme')}
        className={`${motion.surface} grid w-72 gap-3 p-3`}
      >
        <div className='text-[13px] font-medium'>{t('sql_vq_theme')}</div>
        {showModeToggle && (
          <div className='grid gap-1.5'>
            <span className='text-xs text-muted-foreground'>{t('sql_vq_theme_mode')}</span>
            <div className='grid grid-cols-2 gap-1.5'>
              <Button
                type='button'
                size='xs'
                variant={mode === 'light' ? 'default' : 'outline'}
                className='h-7 justify-center gap-1.5 shadow-none'
                aria-pressed={mode === 'light'}
                onClick={() => onModeChange('light')}
              >
                <Sun className='size-3.5' />
                {t('sql_vq_theme_light')}
              </Button>
              <Button
                type='button'
                size='xs'
                variant={mode === 'dark' ? 'default' : 'outline'}
                className='h-7 justify-center gap-1.5 shadow-none'
                aria-pressed={mode === 'dark'}
                onClick={() => onModeChange('dark')}
              >
                <Moon className='size-3.5' />
                {t('sql_vq_theme_dark')}
              </Button>
            </div>
          </div>
        )}
        <div className='grid gap-1.5'>
          <span className='text-xs text-muted-foreground'>{t('sql_vq_theme_preset')}</span>
          <div className='grid grid-cols-2 gap-1.5'>
            {SHADCN_THEME_PRESETS.map((id) => {
              const meta = SHADCN_PRESET_META[id]
              const selected = preset === id
              return (
                <Button
                  key={id}
                  type='button'
                  size='xs'
                  variant='outline'
                  aria-pressed={selected}
                  data-theme-preset={id}
                  className={cn(
                    'h-7 justify-start gap-2 px-2 text-xs font-normal shadow-none',
                    selected && 'border-primary bg-accent text-accent-foreground',
                  )}
                  onClick={() => onPresetChange(id)}
                >
                  <span
                    aria-hidden
                    className='flex size-3.5 shrink-0 items-center justify-center rounded-full text-white'
                    style={{ backgroundColor: meta.swatch }}
                  >
                    {selected && <Check className='size-2.5 stroke-[2.5]' />}
                  </span>
                  <span className='truncate'>{t(`sql_vq_preset_${id}`)}</span>
                </Button>
              )
            })}
          </div>
        </div>
        <div className='grid gap-1.5'>
          <span className='text-xs text-muted-foreground'>{t('sql_vq_theme_radius')}</span>
          <div className='grid grid-cols-5 gap-1'>
            {SHADCN_RADIUS_OPTIONS.map((value) => (
              <Button
                key={value}
                type='button'
                size='xs'
                variant={radius === value ? 'default' : 'outline'}
                aria-pressed={radius === value}
                className='h-7 px-0 text-xs tabular-nums shadow-none'
                onClick={() => onRadiusChange(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>
        <Separator />
        <div className='flex items-center justify-between gap-2'>
          <Label
            htmlFor='vbi-ce-sync-chart-palette'
            className='text-xs font-normal text-muted-foreground cursor-pointer'
          >
            {t('sql_vq_theme_sync_chart')}
          </Label>
          <Switch id='vbi-ce-sync-chart-palette' checked={syncChart} onCheckedChange={onSyncChartChange} />
        </div>
      </PopoverContent>
    </Popover>
  )
})
