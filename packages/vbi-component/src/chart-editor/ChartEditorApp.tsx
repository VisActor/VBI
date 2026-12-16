import type { VBIChartBuilder } from '@visactor/vbi'
import type { DatasetColumn } from '@visactor/vquery'
import { Maximize2, Minimize2, Upload } from 'lucide-react'
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { useShallow } from 'zustand/react/shallow'

import { LocaleSwitcher } from '../components/LocaleSwitcher'
import { ErrorBlock, LoadingPlaceholder } from '../components/ResultStates'
import { ThemeCustomizer } from '../components/ThemeCustomizer'
import { Button } from '../components/ui/button'
import { PortalContainerProvider } from '../components/ui/portal-context'
import { Separator } from '../components/ui/separator'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { TooltipProvider } from '../components/ui/tooltip'
import { type ChartEditorLocale, DEFAULT_LOCALE, I18nProvider, normalizeLocale, useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { type LoadedDataset, loadSupermarketDataset, normalizeCsvRows } from '../query/localDataset'
import { initialConfig, type SourceField, type SourceRows } from '../query/model'
import { inferFields, schemaToSourceFields } from '../query/sourceFields'
import '../styles/shadcn.css'
import {
  buildShadcnStyleVars,
  type HostThemeToken,
  type ShadcnRadius,
  type ShadcnThemePreset,
  type ThemeMode,
} from '../theme/shadcnThemes'
import { ConnectedWorkbench } from './ConnectedWorkbench'
import { QueryActions } from './QueryActions'
import { QueryPreview } from './QueryPreview'
import {
  ChartEditorStoreProvider,
  createChartEditorStore,
  useChartEditorStore,
  useChartEditorStoreApi,
} from './chartEditorStore'
import { type ChartSession, createChartSession } from './chartSession'
import { useVisualQuery } from './useVisualQuery'

const loadCsvImportDialog = () =>
  import('../components/CsvImportDialog').then((mod) => ({ default: mod.CsvImportDialog }))
const CsvImportDialog = lazy(loadCsvImportDialog)

function prefetchCsvImportDialog() {
  void loadCsvImportDialog().catch(() => {})
}

const ConnectedQueryRunner = memo(function ConnectedQueryRunner({
  fields,
  rows,
  builder,
  datasetError,
  onRetryDataset,
}: {
  fields: SourceField[]
  rows: SourceRows | undefined
  builder?: VBIChartBuilder
  datasetError?: Error
  onRetryDataset: () => void
}) {
  const store = useChartEditorStoreApi()
  const config = useChartEditorStore((s) => s.config)
  const setQuery = useChartEditorStore((s) => s.setQuery)
  const source = useMemo(
    () => (datasetError ? { error: datasetError, retry: onRetryDataset } : undefined),
    [datasetError, onRetryDataset],
  )
  const { themeMode, locale } = store.getState()
  const query = useVisualQuery(fields, rows, config, themeMode, locale, builder, source)

  useEffect(() => {
    setQuery(query)
  }, [setQuery, query])

  return null
})

const ConnectedQueryPreview = memo(function ConnectedQueryPreview() {
  const { query, themeMode, resolvedChartTheme, locale } = useChartEditorStore(
    useShallow((s) => ({
      query: s.query,
      themeMode: s.themeMode,
      resolvedChartTheme: s.resolvedChartTheme,
      locale: s.locale,
    })),
  )
  const setReadPng = useChartEditorStore((s) => s.setReadPng)
  return (
    <QueryPreview
      query={query}
      theme={themeMode}
      chartTheme={resolvedChartTheme}
      locale={locale}
      onExportReady={setReadPng}
    />
  )
})

const ConnectedQueryActions = memo(function ConnectedQueryActions() {
  const store = useChartEditorStoreApi()
  const { output, readPng } = useChartEditorStore(
    useShallow((s) => ({
      output: s.activeOutput,
      readPng: s.exportReadPng,
    })),
  )
  const getConfig = useCallback(() => store.getState().config, [store])
  return <QueryActions getConfig={getConfig} output={output} readPng={readPng} />
})

const ConnectedLocaleSwitcher = memo(function ConnectedLocaleSwitcher() {
  const locale = useChartEditorStore((s) => s.locale)
  const setLocale = useChartEditorStore((s) => s.setLocale)
  return <LocaleSwitcher value={locale} onChange={setLocale} />
})

const ConnectedThemeCustomizer = memo(function ConnectedThemeCustomizer({
  showModeToggle,
}: {
  showModeToggle: boolean
}) {
  const { themeMode, themePreset, radius, syncChart } = useChartEditorStore(
    useShallow((s) => ({
      themeMode: s.themeMode,
      themePreset: s.themePreset,
      radius: s.radius,
      syncChart: s.syncChart,
    })),
  )
  const setThemeMode = useChartEditorStore((s) => s.setThemeMode)
  const setThemePreset = useChartEditorStore((s) => s.setThemePreset)
  const setRadius = useChartEditorStore((s) => s.setRadius)
  const setSyncChart = useChartEditorStore((s) => s.setSyncChart)
  return (
    <ThemeCustomizer
      mode={themeMode}
      preset={themePreset}
      radius={radius}
      syncChart={syncChart}
      showModeToggle={showModeToggle}
      onModeChange={setThemeMode}
      onPresetChange={setThemePreset}
      onRadiusChange={setRadius}
      onSyncChartChange={setSyncChart}
    />
  )
})

const ConnectedAppearanceFrame = memo(function ConnectedAppearanceFrame({
  rootRef,
  themeToken,
  className,
  children,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>
  themeToken?: HostThemeToken
  className?: string
  children: ReactNode
}) {
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null)
  const { locale, themeMode, themePreset, radius } = useChartEditorStore(
    useShallow((s) => ({
      locale: s.locale,
      themeMode: s.themeMode,
      themePreset: s.themePreset,
      radius: s.radius,
    })),
  )
  const setLocale = useChartEditorStore((s) => s.setLocale)
  const styleVars = useMemo(() => buildShadcnStyleVars(radius, themeToken), [radius, themeToken])

  return (
    <I18nProvider locale={locale} onLocaleChange={setLocale}>
      <TooltipProvider delayDuration={300}>
        <div
          ref={rootRef}
          className={cn(
            'vbi-ce relative h-full w-full min-h-0 min-w-0',
            themeMode === 'dark' && 'vbi-ce-dark dark',
            className,
          )}
          data-theme={themeMode}
          data-shadcn-theme={themePreset}
          style={styleVars}
        >
          <PortalContainerProvider value={portalEl}>{children}</PortalContainerProvider>
          <div ref={setPortalEl} data-vbi-ce-portal />
        </div>
      </TooltipProvider>
    </I18nProvider>
  )
})

const CsvImportControl = memo(function CsvImportControl({ onImport }: { onImport: (dataset: LoadedDataset) => void }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <>
      <SimpleTooltip content={t('sql_vq_import_csv')} side='bottom'>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className='size-7 text-muted-foreground hover:text-foreground'
          aria-label={t('sql_vq_import_csv')}
          onPointerEnter={prefetchCsvImportDialog}
          onFocus={prefetchCsvImportDialog}
          onClick={() => setOpen(true)}
        >
          <Upload className='size-3.5 stroke-[1.5]' />
        </Button>
      </SimpleTooltip>
      {open && (
        <Suspense fallback={null}>
          <CsvImportDialog open={open} onOpenChange={setOpen} onImport={onImport} />
        </Suspense>
      )}
    </>
  )
})

export type ChartEditorMode = 'view' | 'edit'

export interface ChartEditorProps {
  /** External VBI Chart Builder instance. When omitted, loads the built-in supermarket dataset. */
  builder?: VBIChartBuilder
  /** Show border frame around the component. Defaults to true. */
  border?: boolean
  /** Hide the toolbar language selector. */
  hideLocale?: boolean
  /** Hide the toolbar theme customizer. */
  hideTheme?: boolean
  /** Show shadcn preset/radius picker even when light/dark mode is controlled externally. */
  showThemePresets?: boolean
  /** Controlled or initial UI & chart locale (8 languages supported). */
  locale?: ChartEditorLocale
  /** Render full interactive editor ('edit') or pure chart view ('view'). */
  mode?: ChartEditorMode
  /** Controlled or initial light/dark appearance mode. */
  theme?: ThemeMode
  /** Initial shadcn color preset ('mauve' | 'neutral' | 'blue' | 'emerald' | 'violet' | 'rose' | 'orange' | 'amber'). */
  themePreset?: ShadcnThemePreset
  /** Initial shadcn border radius in rem (0 | 0.3 | 0.5 | 0.625 | 0.75). */
  radius?: ShadcnRadius
  /** Registered VSeed theme name override (e.g. from DashboardRenderer). */
  chartTheme?: string
  /** Optional host design tokens mapped onto shadcn CSS variables. */
  themeToken?: HostThemeToken
  /** Optional pre-loaded local dataset (skips fetching default supermarket CSV). */
  initialDataset?: {
    columns: string[]
    rows: (string | number | null)[][]
    schema?: DatasetColumn[]
  }
  className?: string
}

function isEditableTarget(el: Element) {
  return Boolean(el.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))
}

function useFullscreen(targetRef: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  const [nativeActive, setNativeActive] = useState(false)
  const [fallbackActive, setFallbackActive] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const sync = () => setNativeActive(document.fullscreenElement === targetRef.current)
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [enabled, targetRef])

  const toggle = useCallback(async () => {
    if (!enabled) return
    const target = targetRef.current
    if (!target) return
    if (fallbackActive) {
      setFallbackActive(false)
      return
    }
    try {
      if (document.fullscreenElement === target) {
        await document.exitFullscreen()
        return
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
      if (typeof target.requestFullscreen === 'function') {
        await target.requestFullscreen()
      } else {
        setFallbackActive(true)
      }
    } catch {
      setFallbackActive((value) => !value)
    }
  }, [enabled, targetRef, fallbackActive])

  return {
    active: nativeActive || fallbackActive,
    fallback: fallbackActive,
    exitFallback: () => setFallbackActive(false),
    toggle,
  }
}

function DatasetStatusFallback({ border, error, onRetry }: { border: boolean; error?: Error; onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div className={cn('h-full w-full bg-background text-foreground', border && 'rounded-lg border border-border')}>
      {error ? (
        <ErrorBlock
          title={t('sql_vq_query_error')}
          detail={error.message}
          actionLabel={t('sql_vq_retry')}
          onAction={onRetry}
        />
      ) : (
        <LoadingPlaceholder message={t('sql_vq_preparing')} />
      )}
    </div>
  )
}

const FullscreenButton = memo(function FullscreenButton({
  active,
  onToggle,
}: {
  active: boolean
  onToggle: () => void
}) {
  const { t } = useTranslation()
  const label = t(active ? 'sql_results_exit_fullscreen' : 'sql_results_enter_fullscreen')
  return (
    <SimpleTooltip content={label} side='bottom'>
      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        className='size-7 text-muted-foreground hover:text-foreground'
        aria-label={label}
        onClick={onToggle}
      >
        {active ? <Minimize2 className='size-3.5 stroke-[1.5]' /> : <Maximize2 className='size-3.5 stroke-[1.5]' />}
      </Button>
    </SimpleTooltip>
  )
})

const ChartEditorInner = memo(function ChartEditorInner({
  builder,
  mode,
  border,
  hideLocale,
  hideTheme,
  showThemePresets,
  fields,
  dataset,
  datasetError,
  onRetryDataset,
  onImportDataset,
  session,
  rootRef,
}: {
  builder?: VBIChartBuilder
  mode: ChartEditorMode
  border: boolean
  hideLocale: boolean
  hideTheme: boolean
  showThemePresets: boolean
  fields: SourceField[]
  dataset?: LoadedDataset
  datasetError?: Error
  onRetryDataset: () => void
  onImportDataset: (next: LoadedDataset) => void
  session: ChartSession
  rootRef: React.RefObject<HTMLDivElement | null>
}) {
  const fullscreen = useFullscreen(rootRef, mode === 'edit')

  const fullscreenFallbackRef = useRef(fullscreen.fallback)
  fullscreenFallbackRef.current = fullscreen.fallback
  const exitFallbackRef = useRef(fullscreen.exitFallback)
  exitFallbackRef.current = fullscreen.exitFallback

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented) return
      const target = event.target instanceof Element ? event.target : null
      if (!target || !event.currentTarget.contains(target)) return
      if (fullscreenFallbackRef.current && event.key === 'Escape') {
        event.preventDefault()
        exitFallbackRef.current()
        return
      }
      if (
        event.nativeEvent.isComposing ||
        event.altKey ||
        isEditableTarget(target) ||
        (!event.metaKey && !event.ctrlKey)
      ) {
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'z' || (key === 'y' && !event.shiftKey)) {
        event.preventDefault()
        event.stopPropagation()
        if (key === 'z' && !event.shiftKey) {
          session.undo()
        } else {
          session.redo()
        }
      }
    },
    [session],
  )

  const handleToggleFullscreen = useCallback(() => {
    void fullscreen.toggle()
  }, [fullscreen.toggle])

  const showThemeControl = !hideTheme || showThemePresets

  const preview = useMemo(() => <ConnectedQueryPreview />, [])

  const toolbarActions = useMemo(
    () => (
      <>
        {!builder && <CsvImportControl onImport={onImportDataset} />}
        <ConnectedQueryActions />
        {(!hideLocale || showThemeControl) && (
          <Separator orientation='vertical' className='mx-1 data-[orientation=vertical]:h-4' />
        )}
        {!hideLocale && <ConnectedLocaleSwitcher />}
        {showThemeControl && <ConnectedThemeCustomizer showModeToggle={!hideTheme} />}
        <FullscreenButton active={fullscreen.active} onToggle={handleToggleFullscreen} />
      </>
    ),
    [builder, onImportDataset, hideLocale, showThemeControl, hideTheme, fullscreen.active, handleToggleFullscreen],
  )

  const runner = (
    <ConnectedQueryRunner
      fields={fields}
      rows={dataset?.rows}
      builder={builder}
      datasetError={datasetError}
      onRetryDataset={onRetryDataset}
    />
  )

  if (mode === 'view') {
    return (
      <div
        className={cn(
          'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground',
          border && 'rounded-lg border border-border',
        )}
        data-testid='vbi-chart-editor-view'
      >
        {runner}
        <div className='min-h-0 flex-1 p-2'>{preview}</div>
      </div>
    )
  }

  return (
    <div
      tabIndex={-1}
      data-testid='vbi-chart-editor'
      className={cn(
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground outline-none',
        border && !fullscreen.active && 'rounded-lg border border-border',
        fullscreen.fallback && 'fixed inset-0 z-50 rounded-none border-0',
      )}
      onKeyDown={handleKeyDown}
    >
      {runner}
      <ConnectedWorkbench fields={fields} toolbarActions={toolbarActions}>
        {preview}
      </ConnectedWorkbench>
    </div>
  )
})

export function ChartEditor({
  builder,
  border = true,
  hideLocale = false,
  hideTheme = false,
  showThemePresets = false,
  locale: localeProp = DEFAULT_LOCALE,
  mode = 'edit',
  theme: themeProp = 'light',
  themePreset: initialPreset = 'mauve',
  radius: initialRadius = 0.625,
  chartTheme,
  themeToken,
  initialDataset,
  className,
}: ChartEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const normalizedLocale = normalizeLocale(localeProp)

  // Load dataset in standalone mode (when no external builder is passed)
  const [datasetRetry, setDatasetRetry] = useState(0)
  const [localDataset, setLocalDataset] = useState<LoadedDataset | undefined>(() => {
    if (!initialDataset) return undefined
    const schema =
      initialDataset.schema ??
      inferFields(initialDataset.columns, initialDataset.rows).map<DatasetColumn>((field) => ({
        name: field.name,
        type: field.type,
      }))
    return normalizeCsvRows(
      initialDataset.columns,
      initialDataset.rows.map((row) => row.map((cell) => (cell == null ? '' : String(cell)))),
      schema,
    )
  })
  const [datasetError, setDatasetError] = useState<Error | undefined>()

  useEffect(() => {
    if (builder || localDataset) {
      return
    }
    let active = true
    setDatasetError(undefined)
    void loadSupermarketDataset()
      .then((loaded) => {
        if (active) {
          setLocalDataset(loaded)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setDatasetError(error instanceof Error ? error : new Error(String(error)))
        }
      })
    return () => {
      active = false
    }
  }, [builder, localDataset, datasetRetry])

  // Discover schema when external builder is provided
  const [builderFields, setBuilderFields] = useState<SourceField[]>([])
  useEffect(() => {
    if (!builder) return
    let active = true
    void builder
      .getSchema()
      .then((schema) => {
        if (active) {
          setBuilderFields(schemaToSourceFields(schema as DatasetColumn[]))
        }
      })
      .catch(() => {
        if (active) {
          setBuilderFields([])
        }
      })
    return () => {
      active = false
    }
  }, [builder])

  const fields = builder ? builderFields : (localDataset?.fields ?? [])

  // Manage ChartSession lifecycle cleanly
  const session = useMemo<ChartSession | undefined>(() => {
    if (builder) {
      return createChartSession(builder)
    }
    if (!localDataset) {
      return undefined
    }
    return createChartSession(initialConfig(localDataset.fields, localDataset.rows))
  }, [builder, localDataset])

  // StrictMode-safe ChartSession teardown: defers destroy to a microtask so synchronous
  // StrictMode effect replay never tears down an active session.
  const activeSessionRef = useRef<ChartSession | undefined>(undefined)
  useEffect(() => {
    activeSessionRef.current = session
    return () => {
      activeSessionRef.current = undefined
      if (!session) {
        return
      }
      queueMicrotask(() => {
        if (activeSessionRef.current !== session) {
          session.destroy()
        }
      })
    }
  }, [session])

  const handleRetryDataset = useCallback(() => setDatasetRetry((n) => n + 1), [])
  const handleImportDataset = useCallback((next: LoadedDataset) => setLocalDataset(next), [])

  // Instance-scoped Zustand store holding session projection, query state, and theme/locale appearance
  const store = useMemo(
    () => {
      if (!session) {
        return undefined
      }
      const initialConfigSnapshot = session.getSnapshot().config
      return createChartEditorStore(
        session,
        {
          output: undefined,
          searchFilterValues: undefined,
          canvas: undefined,
          loadingRows: !builder && !localDataset?.rows && !datasetError,
          error: datasetError,
          hasFields: Boolean(
            initialConfigSnapshot.dimensions.length ||
            initialConfigSnapshot.measures.length ||
            initialConfigSnapshot.calculations.length,
          ),
          retry: handleRetryDataset,
        },
        {
          locale: normalizedLocale,
          themeMode: themeProp,
          themePreset: initialPreset,
          radius: initialRadius,
          syncChart: true,
          chartTheme,
        },
      )
    },
    // One isolated Zustand store per ChartSession instance; prop changes sync via effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session],
  )

  useEffect(() => {
    store?.getState().syncAppearance({
      locale: normalizedLocale,
      themeMode: themeProp,
      themePreset: initialPreset,
      radius: initialRadius,
      chartTheme,
    })
  }, [store, normalizedLocale, themeProp, initialPreset, initialRadius, chartTheme])

  const fallbackStyleVars = useMemo(() => buildShadcnStyleVars(initialRadius, themeToken), [initialRadius, themeToken])

  if (!session || !store) {
    return (
      <I18nProvider locale={normalizedLocale}>
        <TooltipProvider delayDuration={300}>
          <div
            ref={rootRef}
            className={cn(
              'vbi-ce relative h-full w-full min-h-0 min-w-0',
              themeProp === 'dark' && 'vbi-ce-dark dark',
              className,
            )}
            data-theme={themeProp}
            data-shadcn-theme={initialPreset}
            style={fallbackStyleVars}
          >
            <DatasetStatusFallback border={border} error={datasetError} onRetry={handleRetryDataset} />
          </div>
        </TooltipProvider>
      </I18nProvider>
    )
  }

  return (
    <ChartEditorStoreProvider store={store} session={session}>
      <ConnectedAppearanceFrame rootRef={rootRef} themeToken={themeToken} className={className}>
        <ChartEditorInner
          builder={builder}
          mode={mode}
          border={border}
          hideLocale={hideLocale}
          hideTheme={hideTheme}
          showThemePresets={showThemePresets}
          fields={fields}
          dataset={localDataset}
          datasetError={datasetError}
          onRetryDataset={handleRetryDataset}
          onImportDataset={handleImportDataset}
          session={session}
          rootRef={rootRef}
        />
      </ConnectedAppearanceFrame>
    </ChartEditorStoreProvider>
  )
}
