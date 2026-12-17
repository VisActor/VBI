import type { CSSProperties } from 'react'

export type ThemeMode = 'light' | 'dark'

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
 * Resolves the VSeed chart theme name for the active light/dark mode or explicit override.
 */
export function resolveChartTheme(mode: ThemeMode, externalChartTheme?: string): string {
  return externalChartTheme ?? mode
}

/**
 * Maps optional external host design tokens (e.g. from `practices/dashboard`) into shadcn CSS variables.
 */
export function buildShadcnStyleVars(themeToken?: HostThemeToken): CSSProperties | undefined {
  if (!themeToken) {
    return undefined
  }
  const vars: Record<string, string> = {}
  if (typeof themeToken.colorPrimary === 'string') {
    vars['--primary'] = themeToken.colorPrimary
    vars['--ring'] = themeToken.colorPrimary
  }
  if (typeof themeToken.colorBgContainer === 'string') {
    vars['--background'] = themeToken.colorBgContainer
    vars['--card'] = themeToken.colorBgContainer
  }
  if (typeof themeToken.colorBgLayout === 'string') {
    vars['--shell'] = themeToken.colorBgLayout
  }
  if (typeof themeToken.colorBgElevated === 'string') {
    vars['--popover'] = themeToken.colorBgElevated
  }
  if (typeof themeToken.colorText === 'string') {
    vars['--foreground'] = themeToken.colorText
    vars['--card-foreground'] = themeToken.colorText
    vars['--popover-foreground'] = themeToken.colorText
    vars['--accent-foreground'] = themeToken.colorText
    vars['--secondary-foreground'] = themeToken.colorText
  }
  if (typeof themeToken.colorBgContainer === 'string' && typeof themeToken.colorText === 'string') {
    vars['--muted'] = `color-mix(in oklab, ${themeToken.colorBgContainer}, ${themeToken.colorText} 4%)`
    vars['--secondary'] = `color-mix(in oklab, ${themeToken.colorBgContainer}, ${themeToken.colorText} 5%)`
    vars['--accent'] = `color-mix(in oklab, ${themeToken.colorBgContainer}, ${themeToken.colorText} 6.5%)`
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
  return Object.keys(vars).length ? (vars as CSSProperties) : undefined
}
