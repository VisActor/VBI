import { useDark, useLang } from '@rspress/core/runtime'
import type { VBIChartBuilder } from '@visactor/vbi'
import { ChartEditor, type ChartEditorMode } from '@visactor/vbi-component'
import { useEffect, useState } from 'react'

import { createSupermarketChartBuilder } from './supermarketBuilder'

const normalizeLocale = (lang: string): 'zh-CN' | 'en-US' => (lang === 'en-US' ? 'en-US' : 'zh-CN')

export const ChartEditorPreviewPractice = () => {
  const dark = useDark()
  const lang = useLang()
  const locale = normalizeLocale(lang)
  const isZh = locale === 'zh-CN'
  const theme = dark ? 'dark' : 'light'

  const [builder, setBuilder] = useState<VBIChartBuilder>()
  const [error, setError] = useState<string>()
  const [mode, setMode] = useState<ChartEditorMode>('view')
  const [dslSnapshot, setDslSnapshot] = useState<string>('')

  useEffect(() => {
    let active = true
    let ownedBuilder: VBIChartBuilder | undefined
    void createSupermarketChartBuilder()
      .then(({ builder: created }) => {
        if (!active) {
          created.doc.destroy()
          return
        }
        ownedBuilder = created
        setBuilder(created)
        setDslSnapshot(JSON.stringify(created.build(), null, 2))
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : String(err))
        }
      })
    return () => {
      active = false
      ownedBuilder?.doc.destroy()
    }
  }, [])

  useEffect(() => {
    if (!builder) return
    return builder.subscribe(({ dsl }) => {
      setDslSnapshot(JSON.stringify(dsl, null, 2))
    })
  }, [builder])

  if (error) {
    return (
      <div className='rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'>
        {error}
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      <div
        className='practice-preview transition-[height] duration-300 ease-out'
        style={{
          width: '100%',
          height:
            mode === 'view' ? 'clamp(460px, calc(100vh - 300px), 580px)' : 'clamp(640px, calc(100vh - 180px), 860px)',
        }}
      >
        {builder ? (
          <ChartEditor builder={builder} mode={mode} onModeChange={setMode} locale={locale} theme={theme} />
        ) : (
          <div className='flex h-full w-full items-center justify-center rounded-xl border border-black/[0.08] bg-neutral-50 text-xs text-neutral-500 dark:border-white/[0.08] dark:bg-neutral-900 dark:text-neutral-400'>
            {isZh ? '正在加载超市示例数据…' : 'Loading supermarket dataset…'}
          </div>
        )}
      </div>

      <div className='overflow-hidden rounded-xl border border-black/[0.08] bg-white dark:border-white/[0.08] dark:bg-neutral-950'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-4 py-2.5 dark:border-white/[0.08]'>
          <div className='flex items-center gap-2 text-xs font-medium text-neutral-800 dark:text-neutral-200'>
            <span>{isZh ? '当前图表配置（VBI DSL）' : 'Current Chart Spec (VBI DSL)'}</span>
            <span className='rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-normal text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'>
              {mode === 'view' ? (isZh ? '预览模式' : 'Preview') : isZh ? '编辑模式' : 'Edit'}
            </span>
          </div>
          <div className='inline-flex items-center rounded-lg bg-neutral-100 p-0.5 text-xs dark:bg-neutral-900'>
            <button
              type='button'
              onClick={() => setMode('view')}
              className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                mode === 'view'
                  ? 'bg-white font-medium text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-100'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              {isZh ? '预览模式' : 'Preview'}
            </button>
            <button
              type='button'
              onClick={() => setMode('edit')}
              className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                mode === 'edit'
                  ? 'bg-white font-medium text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-100'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              {isZh ? '编辑模式' : 'Edit'}
            </button>
          </div>
        </div>
        <pre
          className='m-0 max-h-60 overflow-auto p-4 font-mono text-[11.5px] leading-relaxed text-neutral-700 dark:text-neutral-300'
          style={{ margin: 0 }}
        >
          {dslSnapshot || '{}'}
        </pre>
      </div>
    </div>
  )
}
