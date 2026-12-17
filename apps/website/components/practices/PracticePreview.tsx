import { useDark, useLang } from '@rspress/core/runtime'
import type { ComponentType } from 'react'

const SUPPORTED_PRACTICE_LOCALES = ['zh-CN', 'en-US'] as const

type PracticeLocale = (typeof SUPPORTED_PRACTICE_LOCALES)[number]

type PracticePreviewProps = {
  App: ComponentType<any>
}

const supportedPracticeLocales = new Set<string>(SUPPORTED_PRACTICE_LOCALES)

const normalizePracticeLocale = (lang: string): PracticeLocale => {
  return supportedPracticeLocales.has(lang) ? (lang as PracticeLocale) : 'zh-CN'
}

export const PracticePreview = ({ App }: PracticePreviewProps) => {
  const dark = useDark()
  const lang = useLang()
  const locale = normalizePracticeLocale(lang)
  const theme = dark ? 'dark' : 'light'

  return (
    <div className='practice-preview' style={{ width: '100%', height: 'clamp(640px, calc(100vh - 180px), 900px)' }}>
      <App locale={locale} theme={theme} />
    </div>
  )
}
