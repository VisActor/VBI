import type { VSeed } from '@visactor/vseed'
import { useEffect, useRef, useState } from 'react'

import type { ReadChartPng } from '../chartImage'
import { ErrorBlock, LoadingPlaceholder } from '../components/ResultStates'
import { useTranslation } from '../i18n'
import { rendererKind } from './rendererKind'
import type { RendererKind, RenderSpec } from './spec'

interface QueryCanvasProps {
  seed: VSeed
  theme: 'light' | 'dark'
  chartTheme?: string
  locale?: string
  onExportReady?: (readPng: ReadChartPng | null) => void
}

interface CanvasInstance {
  update(spec: RenderSpec): void | Promise<unknown>
  png(): string | Promise<string>
  release(): void
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

async function loadRenderer(kind: RendererKind) {
  if (kind === 'chart') {
    return (await import('./chart')).createChart
  }
  const { createTable } = await import('./table')
  return (element: HTMLElement, spec: RenderSpec) => createTable(element, kind, spec)
}

export default function QueryCanvas({ seed, theme, chartTheme, locale, onExportReady }: QueryCanvasProps) {
  const { t, locale: currentLocale } = useTranslation()
  const container = useRef<HTMLDivElement>(null)
  const current = useRef<{
    kind: RendererKind
    instance: CanvasInstance
  } | null>(null)
  const pending = useRef(Promise.resolve())
  const [attempt, setAttempt] = useState(0)
  const [frame, setFrame] = useState<{ key: string; seed: VSeed; error?: string }>()
  const language = locale ?? currentLocale
  const reducedMotion = useReducedMotion()
  const renderKey = `${theme}:${chartTheme ?? ''}:${language}:${reducedMotion}:${attempt}`
  const drawing = frame?.seed !== seed || frame?.key !== renderKey
  const failure = drawing ? undefined : frame?.error

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const draw = async () => {
      if (signal.aborted || !container.current) {
        return
      }
      const kind = rendererKind(seed)
      const [{ spec }, create] = await Promise.all([
        import('./spec').then(({ buildRenderSpec }) =>
          buildRenderSpec(seed, theme, language, reducedMotion, signal, chartTheme),
        ),
        current.current?.kind === kind ? undefined : loadRenderer(kind),
      ])
      if (signal.aborted) {
        return
      }
      if (create) {
        current.current?.instance.release()
        current.current = null
        const instance = await create(container.current, spec)
        if (signal.aborted) {
          instance.release()
          return
        }
        current.current = { kind, instance }
      } else if (current.current) {
        await current.current.instance.update(spec)
      }
      if (!signal.aborted && current.current) {
        onExportReady?.(current.current.instance.png)
        setFrame({ key: renderKey, seed })
      }
    }
    pending.current = pending.current.then(draw).catch((error: unknown) => {
      if (signal.aborted) {
        return
      }
      current.current?.instance.release()
      current.current = null
      setFrame({
        key: renderKey,
        seed,
        error: error instanceof Error ? error.message : String(error),
      })
    })
    return () => {
      controller.abort()
      onExportReady?.(null)
    }
  }, [seed, theme, chartTheme, language, reducedMotion, attempt, renderKey, onExportReady])

  useEffect(
    () => () => {
      pending.current = pending.current.then(() => {
        current.current?.instance.release()
        current.current = null
      })
    },
    [],
  )

  return (
    <div className='relative h-full min-h-0 w-full overflow-hidden'>
      <div
        ref={container}
        className={drawing ? 'invisible h-full w-full' : 'relative h-full w-full'}
        aria-hidden={drawing || undefined}
        inert={drawing}
      />
      {drawing && (
        <div role='status' className='absolute inset-0'>
          <LoadingPlaceholder message={t('sql_vq_preparing')} />
        </div>
      )}
      {failure !== undefined && (
        <div className='absolute inset-0 bg-background' role='alert'>
          <ErrorBlock
            title={t('sql_vq_render_error')}
            detail={failure}
            actionLabel={t('sql_vq_retry')}
            onAction={() => setAttempt((value) => value + 1)}
          />
        </div>
      )}
    </div>
  )
}
