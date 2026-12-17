import { useDark, useLang } from '@rspress/core/runtime'
import type { VBIChartBuilder } from '@visactor/vbi'
import { ChartEditor, type ChartEditorMode } from '@visactor/vbi-component'
import { useCallback, useEffect, useRef, useState } from 'react'

import { createCollabSupermarketBuilders } from './supermarketBuilder'

const normalizeLocale = (lang: string): 'zh-CN' | 'en-US' => (lang === 'en-US' ? 'en-US' : 'zh-CN')
const PEER_SYNC_ORIGIN = 'collab-peer-sync'

export const ChartEditorCollabPractice = () => {
  const dark = useDark()
  const lang = useLang()
  const locale = normalizeLocale(lang)
  const isZh = locale === 'zh-CN'
  const theme = dark ? 'dark' : 'light'

  const [builders, setBuilders] = useState<{ a: VBIChartBuilder; b: VBIChartBuilder }>()
  const [error, setError] = useState<string>()
  const [modeA, setModeA] = useState<ChartEditorMode>('view')
  const [modeB, setModeB] = useState<ChartEditorMode>('edit')
  const [syncEnabled, setSyncEnabled] = useState(true)
  const [syncCount, setSyncCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)

  const syncEnabledRef = useRef(syncEnabled)
  syncEnabledRef.current = syncEnabled
  const pendingFromARef = useRef<Uint8Array[]>([])
  const pendingFromBRef = useRef<Uint8Array[]>([])

  useEffect(() => {
    let active = true
    let owned: { a: VBIChartBuilder; b: VBIChartBuilder } | undefined
    void createCollabSupermarketBuilders()
      .then(({ builderA, builderB }) => {
        if (!active) {
          builderA.doc.destroy()
          builderB.doc.destroy()
          return
        }
        owned = { a: builderA, b: builderB }
        setBuilders(owned)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : String(err))
        }
      })
    return () => {
      active = false
      owned?.a.doc.destroy()
      owned?.b.doc.destroy()
    }
  }, [])

  useEffect(() => {
    if (!builders) return
    const { a, b } = builders
    const onUpdateA = (update: Uint8Array, origin: unknown) => {
      if (origin === PEER_SYNC_ORIGIN) return
      if (syncEnabledRef.current) {
        b.applyUpdate(update, PEER_SYNC_ORIGIN)
        setSyncCount((n) => n + 1)
      } else {
        pendingFromARef.current.push(update)
        setPendingCount(pendingFromARef.current.length + pendingFromBRef.current.length)
      }
    }
    const onUpdateB = (update: Uint8Array, origin: unknown) => {
      if (origin === PEER_SYNC_ORIGIN) return
      if (syncEnabledRef.current) {
        a.applyUpdate(update, PEER_SYNC_ORIGIN)
        setSyncCount((n) => n + 1)
      } else {
        pendingFromBRef.current.push(update)
        setPendingCount(pendingFromARef.current.length + pendingFromBRef.current.length)
      }
    }
    a.doc.on('update', onUpdateA)
    b.doc.on('update', onUpdateB)
    return () => {
      a.doc.off('update', onUpdateA)
      b.doc.off('update', onUpdateB)
    }
  }, [builders])

  const handleToggleSync = useCallback(() => {
    setSyncEnabled((prev) => {
      const next = !prev
      if (next && builders) {
        const queuedA = pendingFromARef.current.splice(0)
        const queuedB = pendingFromBRef.current.splice(0)
        for (const update of queuedA) {
          builders.b.applyUpdate(update, PEER_SYNC_ORIGIN)
        }
        for (const update of queuedB) {
          builders.a.applyUpdate(update, PEER_SYNC_ORIGIN)
        }
        const merged = queuedA.length + queuedB.length
        if (merged > 0) {
          setSyncCount((n) => n + merged)
        }
        setPendingCount(0)
      }
      return next
    })
  }, [builders])

  if (error) {
    return (
      <div className='rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'>
        {error}
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white px-4 py-2.5 text-xs dark:border-white/[0.08] dark:bg-neutral-950'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <span className='inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-100'>
            <span className={`inline-block size-2 rounded-full ${syncEnabled ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {syncEnabled
              ? isZh
                ? '实时协同已开启'
                : 'Live Sync On'
              : isZh
                ? '同步已暂停（离线编辑中）'
                : 'Sync Paused (Offline)'}
          </span>
          <span className='rounded-md bg-neutral-100 px-2 py-0.5 tabular-nums text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'>
            {isZh ? `已同步 ${syncCount} 次修改` : `${syncCount} synced`}
          </span>
          {pendingCount > 0 && (
            <span className='rounded-md bg-amber-100 px-2 py-0.5 tabular-nums text-amber-800 dark:bg-amber-950 dark:text-amber-300'>
              {isZh ? `${pendingCount} 项待合并` : `${pendingCount} pending`}
            </span>
          )}
        </div>
        <button
          type='button'
          data-testid='collab-sync-toggle'
          onClick={handleToggleSync}
          className='cursor-pointer rounded-md border border-black/[0.1] bg-neutral-50 px-2.5 py-1 font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
        >
          {syncEnabled
            ? isZh
              ? '暂停同步（模拟离线）'
              : 'Pause Sync (Go Offline)'
            : isZh
              ? '恢复同步并合并'
              : 'Resume & Merge'}
        </button>
      </div>

      {/* Collaborator A — starts in Preview mode (view) on top */}
      <section className='flex flex-col gap-2' data-testid='collab-peer-a'>
        <div className='flex items-center justify-between px-0.5 text-xs'>
          <div className='flex items-center gap-2'>
            <span className='inline-flex size-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300'>
              A
            </span>
            <span className='font-medium text-neutral-800 dark:text-neutral-100'>
              {isZh ? '协作者 A' : 'Collaborator A'}
            </span>
            <span className='rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'>
              {modeA === 'view' ? (isZh ? '预览中' : 'Previewing') : isZh ? '编辑中' : 'Editing'}
            </span>
          </div>
          <span className='text-neutral-500 dark:text-neutral-400'>
            {modeA === 'view'
              ? isZh
                ? '当前为预览视图，可快捷切图或勾选字段，点击「编辑」随时展开工作台'
                : 'Preview view for quick exploration; click Edit to open the full workbench'
              : isZh
                ? '当前为完整编辑视图，任意调整都会实时同步给下方协作者 B'
                : 'Full editing view; every change syncs live to Collaborator B'}
          </span>
        </div>
        <div
          className='practice-preview transition-[height] duration-300 ease-out'
          style={{
            width: '100%',
            height: modeA === 'view' ? '440px' : '640px',
          }}
        >
          {builders ? (
            <ChartEditor builder={builders.a} mode={modeA} onModeChange={setModeA} locale={locale} theme={theme} />
          ) : (
            <div className='flex h-full w-full items-center justify-center rounded-xl border border-black/[0.08] bg-neutral-50 text-xs text-neutral-500 dark:border-white/[0.08] dark:bg-neutral-900 dark:text-neutral-400'>
              {isZh ? '正在初始化协同文档…' : 'Initializing collaborative document…'}
            </div>
          )}
        </div>
      </section>

      {/* Collaborator B — starts in Edit mode (edit) below */}
      <section className='flex flex-col gap-2' data-testid='collab-peer-b'>
        <div className='flex items-center justify-between px-0.5 text-xs'>
          <div className='flex items-center gap-2'>
            <span className='inline-flex size-5 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'>
              B
            </span>
            <span className='font-medium text-neutral-800 dark:text-neutral-100'>
              {isZh ? '协作者 B' : 'Collaborator B'}
            </span>
            <span className='rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'>
              {modeB === 'view' ? (isZh ? '预览中' : 'Previewing') : isZh ? '编辑中' : 'Editing'}
            </span>
          </div>
          <span className='text-neutral-500 dark:text-neutral-400'>
            {modeB === 'edit'
              ? isZh
                ? '当前为完整编辑视图，调整字段或筛选条件会实时同步到上方协作者 A'
                : 'Full editing view; field and filter changes sync live to Collaborator A'
              : isZh
                ? '当前为预览视图，可快捷切图或勾选字段，点击「编辑」随时展开工作台'
                : 'Preview view for quick exploration; click Edit to open the full workbench'}
          </span>
        </div>
        <div
          className='practice-preview transition-[height] duration-300 ease-out'
          style={{
            width: '100%',
            height: modeB === 'view' ? '440px' : '660px',
          }}
        >
          {builders ? (
            <ChartEditor builder={builders.b} mode={modeB} onModeChange={setModeB} locale={locale} theme={theme} />
          ) : (
            <div className='flex h-full w-full items-center justify-center rounded-xl border border-black/[0.08] bg-neutral-50 text-xs text-neutral-500 dark:border-white/[0.08] dark:bg-neutral-900 dark:text-neutral-400'>
              {isZh ? '正在初始化协同文档…' : 'Initializing collaborative document…'}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
