import { Builder, registerTokenTheme, type TokenThemeDefinition } from '@visactor/vseed'
import type { CSSProperties } from 'react'

export type ThemeMode = 'light' | 'dark'

export const SHADCN_THEME_PRESETS = [
  'mauve',
  'neutral',
  'blue',
  'emerald',
  'violet',
  'rose',
  'orange',
  'amber',
] as const

export type ShadcnThemePreset = (typeof SHADCN_THEME_PRESETS)[number]

export const SHADCN_RADIUS_OPTIONS = [0, 0.3, 0.5, 0.625, 0.75] as const
export type ShadcnRadius = (typeof SHADCN_RADIUS_OPTIONS)[number]

export interface ShadcnThemePresetMeta {
  id: ShadcnThemePreset
  swatch: string
  lightChartColors: [string, string, ...string[]]
  darkChartColors: [string, string, ...string[]]
  lightAccent: string
  darkAccent: string
  lightLinear: [string, string]
  darkLinear: [string, string]
}

export const SHADCN_PRESET_META: Record<ShadcnThemePreset, ShadcnThemePresetMeta> = {
  mauve: {
    id: 'mauve',
    swatch: '#524959',
    lightAccent: '#6366f1',
    darkAccent: '#818cf8',
    lightChartColors: ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'],
    darkChartColors: ['#818cf8', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#2dd4bf', '#fb923c'],
    lightLinear: ['#e0e7ff', '#4338ca'],
    darkLinear: ['#1e1b4b', '#818cf8'],
  },
  neutral: {
    id: 'neutral',
    swatch: '#525252',
    lightAccent: '#262626',
    darkAccent: '#e5e5e5',
    lightChartColors: ['#262626', '#525252', '#737373', '#a3a3a3', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444'],
    darkChartColors: ['#e5e5e5', '#a3a3a3', '#737373', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#c084fc'],
    lightLinear: ['#e5e5e5', '#171717'],
    darkLinear: ['#262626', '#f5f5f5'],
  },
  blue: {
    id: 'blue',
    swatch: '#2563eb',
    lightAccent: '#2563eb',
    darkAccent: '#3b82f6',
    lightChartColors: ['#2563eb', '#06b6d4', '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6'],
    darkChartColors: ['#60a5fa', '#22d3ee', '#818cf8', '#34d399', '#fbbf24', '#f472b6', '#93c5fd', '#2dd4bf'],
    lightLinear: ['#dbeafe', '#1d4ed8'],
    darkLinear: ['#172554', '#60a5fa'],
  },
  emerald: {
    id: 'emerald',
    swatch: '#10b981',
    lightAccent: '#059669',
    darkAccent: '#10b981',
    lightChartColors: ['#059669', '#0d9488', '#0ea5e9', '#84cc16', '#f59e0b', '#6366f1', '#10b981', '#f97316'],
    darkChartColors: ['#34d399', '#2dd4bf', '#38bdf8', '#a3e635', '#fbbf24', '#818cf8', '#6ee7b7', '#fb923c'],
    lightLinear: ['#d1fae5', '#047857'],
    darkLinear: ['#022c22', '#34d399'],
  },
  violet: {
    id: 'violet',
    swatch: '#7c3aed',
    lightAccent: '#7c3aed',
    darkAccent: '#8b5cf6',
    lightChartColors: ['#7c3aed', '#ec4899', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#a855f7', '#f43f5e'],
    darkChartColors: ['#a78bfa', '#f472b6', '#60a5fa', '#22d3ee', '#34d399', '#fbbf24', '#c084fc', '#fb7185'],
    lightLinear: ['#ede9fe', '#6d28d9'],
    darkLinear: ['#2e1065', '#a78bfa'],
  },
  rose: {
    id: 'rose',
    swatch: '#e11d48',
    lightAccent: '#e11d48',
    darkAccent: '#f43f5e',
    lightChartColors: ['#e11d48', '#f97316', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#6366f1'],
    darkChartColors: ['#fb7185', '#fb923c', '#a78bfa', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#818cf8'],
    lightLinear: ['#ffe4e6', '#be123c'],
    darkLinear: ['#4c0519', '#fb7185'],
  },
  orange: {
    id: 'orange',
    swatch: '#ea580c',
    lightAccent: '#ea580c',
    darkAccent: '#f97316',
    lightChartColors: ['#ea580c', '#f59e0b', '#0ea5e9', '#10b981', '#8b5cf6', '#e11d48', '#fb923c', '#14b8a6'],
    darkChartColors: ['#fb923c', '#fbbf24', '#38bdf8', '#34d399', '#a78bfa', '#fb7185', '#fdba74', '#2dd4bf'],
    lightLinear: ['#ffedd5', '#c2410c'],
    darkLinear: ['#431407', '#fb923c'],
  },
  amber: {
    id: 'amber',
    swatch: '#d97706',
    lightAccent: '#d97706',
    darkAccent: '#f59e0b',
    lightChartColors: ['#d97706', '#0ea5e9', '#10b981', '#ea580c', '#6366f1', '#ec4899', '#f59e0b', '#14b8a6'],
    darkChartColors: ['#fbbf24', '#38bdf8', '#34d399', '#fb923c', '#818cf8', '#f472b6', '#fcd34d', '#2dd4bf'],
    lightLinear: ['#fef3c7', '#b45309'],
    darkLinear: ['#451a03', '#fbbf24'],
  },
}

const registeredShadcnChartThemes = new Set<string>()

/**
 * Registers and returns a VSeed tokenTheme name synchronized with the selected shadcn preset and mode.
 * For default `mauve` when `syncChart` is false, falls back to VSeed's built-in `'light'` / `'dark'` theme.
 */
export function resolveShadcnChartTheme(
  mode: ThemeMode,
  preset: ShadcnThemePreset,
  syncChart: boolean,
  externalChartTheme?: string,
): string {
  if (externalChartTheme) {
    return externalChartTheme
  }
  if (!syncChart || preset === 'mauve') {
    return mode
  }
  const themeName = `shadcn-${preset}-${mode}`
  if (!registeredShadcnChartThemes.has(themeName) && !Builder.getTheme(themeName)) {
    const meta = SHADCN_PRESET_META[preset]
    const isDark = mode === 'dark'
    const definition: TokenThemeDefinition = {
      baseTheme: mode,
      colorScheme: isDark ? meta.darkChartColors : meta.lightChartColors,
      linearColorScheme: isDark ? meta.darkLinear : meta.lightLinear,
      accentColor: isDark ? meta.darkAccent : meta.lightAccent,
      surfaceColor: isDark ? '#1a1a1a' : '#ffffff',
      surfaceBackgroundColor: 'transparent',
      textPrimary: isDark ? '#fafafa' : '#18181b',
      textSecondary: isDark ? '#a1a1aa' : '#71717a',
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e4e4e7',
      tooltipBackgroundColor: isDark ? '#262626' : '#ffffff',
      tooltipBorderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : '#e4e4e7',
    }
    registerTokenTheme(themeName, definition, { ensureRegisterAll: false })
    registeredShadcnChartThemes.add(themeName)
  }
  return themeName
}

export interface HostThemeToken {
  colorPrimary?: string
  colorBgContainer?: string
  colorBgElevated?: string
  colorBgLayout?: string
  colorText?: string
  colorTextSecondary?: string
  colorBorder?: string
  colorBorderSecondary?: string
  borderRadius?: number
  fontFamily?: string
  [key: string]: unknown
}

/**
 * Maps external host tokens (e.g. from `practices/dashboard`) and shadcn radius into CSS variables.
 */
export function buildShadcnStyleVars(radius: ShadcnRadius, themeToken?: HostThemeToken): CSSProperties {
  const vars: Record<string, string> = {
    '--radius': `${radius}rem`,
  }
  if (!themeToken) {
    return vars as CSSProperties
  }
  if (typeof themeToken.colorPrimary === 'string') {
    vars['--primary'] = themeToken.colorPrimary
    vars['--ring'] = themeToken.colorPrimary
  }
  if (typeof themeToken.colorBgContainer === 'string') {
    vars['--background'] = themeToken.colorBgContainer
    vars['--card'] = themeToken.colorBgContainer
  }
  if (typeof themeToken.colorBgElevated === 'string') {
    vars['--popover'] = themeToken.colorBgElevated
  }
  if (typeof themeToken.colorText === 'string') {
    vars['--foreground'] = themeToken.colorText
    vars['--card-foreground'] = themeToken.colorText
    vars['--popover-foreground'] = themeToken.colorText
  }
  if (typeof themeToken.colorTextSecondary === 'string') {
    vars['--muted-foreground'] = themeToken.colorTextSecondary
  }
  if (typeof themeToken.colorBorderSecondary === 'string') {
    vars['--border'] = themeToken.colorBorderSecondary
    vars['--input'] = themeToken.colorBorderSecondary
  } else if (typeof themeToken.colorBorder === 'string') {
    vars['--border'] = themeToken.colorBorder
    vars['--input'] = themeToken.colorBorder
  }
  if (typeof themeToken.borderRadius === 'number') {
    vars['--radius'] = `${themeToken.borderRadius}px`
  }
  if (typeof themeToken.fontFamily === 'string') {
    vars['--vbi-ce-font-family'] = themeToken.fontFamily
  }
  return vars as CSSProperties
}
