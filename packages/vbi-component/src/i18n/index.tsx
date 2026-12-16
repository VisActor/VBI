import type { Locale } from '@visactor/vseed'
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'

import deDE from './locales/de-DE.json'
import enUS from './locales/en-US.json'
import frFR from './locales/fr-FR.json'
import idID from './locales/id-ID.json'
import jaJP from './locales/ja-JP.json'
import koKR from './locales/ko-KR.json'
import viVN from './locales/vi-VN.json'
import zhCN from './locales/zh-CN.json'

export const SUPPORTED_LOCALES = ['zh-CN', 'en-US', 'ja-JP', 'de-DE', 'id-ID', 'fr-FR', 'ko-KR', 'vi-VN'] as const
export type ChartEditorLocale = Locale

export const DEFAULT_LOCALE: ChartEditorLocale = 'zh-CN'

export const LOCALE_LABELS: Record<ChartEditorLocale, string> = {
  'zh-CN': '中文',
  'en-US': 'English',
  'ja-JP': '日本語',
  'de-DE': 'Deutsch',
  'id-ID': 'Bahasa Indonesia',
  'fr-FR': 'Français',
  'ko-KR': '한국어',
  'vi-VN': 'Tiếng Việt',
}

export type TranslationParams = Record<string, string | number | boolean | null | undefined>
export type Translate = (key: string, params?: TranslationParams) => string

type Dictionary = Record<string, string>

const dictionaries: Record<ChartEditorLocale, Dictionary> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ja-JP': jaJP,
  'de-DE': deDE,
  'id-ID': idID,
  'fr-FR': frFR,
  'ko-KR': koKR,
  'vi-VN': viVN,
}

export function normalizeLocale(value?: string): ChartEditorLocale {
  if (value && Object.prototype.hasOwnProperty.call(dictionaries, value)) {
    return value as ChartEditorLocale
  }
  if (value?.startsWith('en')) return 'en-US'
  if (value?.startsWith('ja')) return 'ja-JP'
  if (value?.startsWith('ko')) return 'ko-KR'
  if (value?.startsWith('de')) return 'de-DE'
  if (value?.startsWith('fr')) return 'fr-FR'
  if (value?.startsWith('id')) return 'id-ID'
  if (value?.startsWith('vi')) return 'vi-VN'
  return DEFAULT_LOCALE
}

function formatMessage(template: string, locale: ChartEditorLocale, params?: TranslationParams): string {
  if (!params) {
    return template
  }

  // Support simple ICU plural blocks like {count, plural, one {# value} other {# values}}
  let resolved = template.replace(
    /\{(\w+),\s*plural,\s*one\s*\{([^}]*)\}\s*other\s*\{([^}]*)\}\}/g,
    (_match, key: string, one: string, other: string) => {
      const value = Number(params[key] ?? 0)
      const branch = value === 1 ? one : other
      return branch.replaceAll('#', String(value))
    },
  )

  // Support {max, number}
  resolved = resolved.replace(/\{(\w+),\s*number\}/g, (match, key: string) => {
    const value = params[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      return new Intl.NumberFormat(locale).format(value)
    }
    return value == null ? match : String(value)
  })

  // Support {param} and {{param}}
  return resolved.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (match, key: string) => {
    const value = params[key]
    return value === undefined || value === null ? match : String(value)
  })
}

export function translate(locale: ChartEditorLocale, key: string, params?: TranslationParams): string {
  const dict = dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE]
  const raw = Object.prototype.hasOwnProperty.call(dict, key)
    ? dict[key]
    : Object.prototype.hasOwnProperty.call(dictionaries['en-US'], key)
      ? dictionaries['en-US'][key]
      : undefined
  if (typeof raw !== 'string') {
    return key
  }
  return formatMessage(raw, locale, params)
}

interface I18nContextValue {
  locale: ChartEditorLocale
  setLocale: (locale: ChartEditorLocale) => void
  t: Translate
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
})

export function I18nProvider({
  locale,
  onLocaleChange,
  children,
}: {
  locale: ChartEditorLocale
  onLocaleChange?: (locale: ChartEditorLocale) => void
  children: ReactNode
}) {
  const t = useCallback<Translate>((key, params) => translate(locale, key, params), [locale])
  const setLocale = useCallback(
    (next: ChartEditorLocale) => {
      onLocaleChange?.(next)
    },
    [onLocaleChange],
  )
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation() {
  return useContext(I18nContext)
}
