import type { VBIChartBuilder } from '@visactor/vbi'
import type { DatasetColumn } from '@visactor/vquery'
import {
  Check,
  Copy,
  Eye,
  FileSpreadsheet,
  Globe,
  ImageDown,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  Pencil,
  Sun,
  Upload,
} from 'lucide-react'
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

import { ErrorBlock, LoadingPlaceholder } from '../components/ResultStates'
import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRadioItemIndicator,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { PortalContainerProvider } from '../components/ui/portal-context'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { TooltipProvider } from '../components/ui/tooltip'
import {
  type ChartEditorLocale,
  DEFAULT_LOCALE,
  I18nProvider,
  LOCALE_LABELS,
  normalizeLocale,
  SUPPORTED_LOCALES,
  useTranslation,
} from '../i18n'
import { cn } from '../lib/utils'
import {
  createSupermarketDemoConfig,
  type LoadedDataset,
  loadSupermarketDataset,
  normalizeCsvRows,
} from '../query/localDataset'
import { allowsDetailRows, initialConfig, type SourceField, type SourceRows } from '../query/model'
import { inferFields, schemaToSourceFields } from '../query/sourceFields'
import '../styles/shadcn.css'
import { buildShadcnStyleVars, type HostThemeToken, type ThemeMode } from '../theme/shadcnThemes'
import { ConnectedWorkbench } from './ConnectedWorkbench'
import { useQueryExportActions } from './QueryActions'
import { QueryPreview } from './QueryPreview'
import { DetailModeControl } from '../visual-query/DetailModeControl'
import motion from '../visual-query/menuMotion.module.css'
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

const ConnectedDetailModeMenuItem = memo(function ConnectedDetailModeMenuItem() {
  const store = useChartEditorStoreApi()
  const edit = useChartEditorStore((s) => s.edit)
  useChartEditorStore(
    useShallow((s) => ({
      queryMode: s.config.queryMode,
      allowsDetail: allowsDetailRows(s.config),
    })),
  )
  return <DetailModeControl variant='menu' config={store.getState().config} onChange={edit} />
})

const ConnectedToolbarMenu = memo(function ConnectedToolbarMenu({
  canImportCsv,
  isView = false,
  onImportDataset,
  hideLocale,
  hideTheme,
  fullscreenActive,
  onToggleFullscreen,
}: {
  canImportCsv: boolean
  isView?: boolean
  onImportDataset: (dataset: LoadedDataset) => void
  hideLocale: boolean
  hideTheme: boolean
  fullscreenActive: boolean
  onToggleFullscreen: () => void
}) {
  const { t } = useTranslation()
  const store = useChartEditorStoreApi()
  const [menuOpen, setMenuOpen] = useState(false)
  const [csvOpen, setCsvOpen] = useState(false)

  const { output, readPng, locale, themeMode } = useChartEditorStore(
    useShallow((s) => ({
      output: s.activeOutput,
      readPng: s.exportReadPng,
      locale: s.locale,
      themeMode: s.themeMode,
    })),
  )
  const setLocale = useChartEditorStore((s) => s.setLocale)
  const setThemeMode = useChartEditorStore((s) => s.setThemeMode)
  const getConfig = useCallback(() => store.getState().config, [store])
  const { hasRows, csvBusy, copied, feedbackError, handleCsv, handlePng, handleCopyPng } = useQueryExportActions({
    output,
    getConfig,
    readPng,
  })

  const moreLabel = t('sql_vq_more_actions')
  const nextThemeMode: ThemeMode = themeMode === 'dark' ? 'light' : 'dark'
  const themeLabel = t(nextThemeMode === 'dark' ? 'sql_vq_theme_dark' : 'sql_vq_theme_light')
  const fullscreenLabel = t(fullscreenActive ? 'sql_results_exit_fullscreen' : 'sql_results_enter_fullscreen')

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <SimpleTooltip content={moreLabel} side='bottom' disabled={menuOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              data-testid='toolbar-more-menu'
              aria-label={moreLabel}
              className='size-7 text-muted-foreground hover:text-foreground'
              onPointerEnter={canImportCsv ? prefetchCsvImportDialog : undefined}
              onFocus={canImportCsv ? prefetchCsvImportDialog : undefined}
            >
              <MoreHorizontal className='size-4 stroke-[1.6]' />
            </Button>
          </DropdownMenuTrigger>
        </SimpleTooltip>
        <DropdownMenuContent align='end' collisionPadding={8} className={`${motion.surface} min-w-48`}>
          {!isView && (
            <>
              <ConnectedDetailModeMenuItem />
              <DropdownMenuSeparator />
            </>
          )}
          {!isView && canImportCsv && (
            <DropdownMenuItem
              className='min-h-7 py-1 text-xs'
              onSelect={() => {
                setCsvOpen(true)
              }}
            >
              <Upload className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
              <span>{t('sql_vq_import_csv')}</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className='min-h-7 py-1 text-xs'
            disabled={!hasRows || csvBusy}
            onSelect={() => void handleCsv()}
          >
            {csvBusy ? (
              <Loader2 className='size-3.5 animate-spin text-muted-foreground' strokeWidth={1.6} />
            ) : (
              <FileSpreadsheet className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
            )}
            <span>{feedbackError ?? t('sql_vq_download_csv')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className='min-h-7 py-1 text-xs'
            disabled={!hasRows || !readPng}
            onSelect={() => void handlePng()}
          >
            <ImageDown className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
            <span>{t('sql_vq_export_png')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className='min-h-7 py-1 text-xs'
            disabled={!hasRows || !readPng}
            onSelect={() => void handleCopyPng()}
          >
            {copied ? (
              <Check className='size-3.5 text-primary' strokeWidth={1.75} />
            ) : (
              <Copy className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
            )}
            <span>{copied ? t('copied_to_clipboard') : t('copy_picture')}</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {!hideLocale && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger data-testid='locale-switcher' className='min-h-7 py-1 text-xs'>
                <Globe className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
                <span>{t('sql_vq_language')}</span>
                <span className='ml-auto pl-3 text-[11px] text-muted-foreground'>{LOCALE_LABELS[locale]}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className={motion.surface}>
                  <DropdownMenuRadioGroup value={locale} aria-label={t('sql_vq_language')}>
                    {SUPPORTED_LOCALES.map((loc) => (
                      <DropdownMenuRadioItem
                        key={loc}
                        value={loc}
                        className='min-h-7 py-1 text-xs'
                        indicator={<DropdownMenuRadioItemIndicator className='text-primary' />}
                        onSelect={() => setLocale(loc)}
                      >
                        {LOCALE_LABELS[loc]}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          )}
          {!hideTheme && (
            <DropdownMenuItem
              data-testid='theme-toggle'
              className='min-h-7 py-1 text-xs'
              onSelect={() => setThemeMode(nextThemeMode)}
            >
              {themeMode === 'dark' ? (
                <Sun className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
              ) : (
                <Moon className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
              )}
              <span>{themeLabel}</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            data-testid='fullscreen-toggle'
            className='min-h-7 py-1 text-xs'
            onSelect={onToggleFullscreen}
          >
            {fullscreenActive ? (
              <Minimize2 className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
            ) : (
              <Maximize2 className='size-3.5 text-muted-foreground' strokeWidth={1.6} />
            )}
            <span>{fullscreenLabel}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {!isView && canImportCsv && csvOpen && (
        <Suspense fallback={null}>
          <CsvImportDialog open={csvOpen} onOpenChange={setCsvOpen} onImport={onImportDataset} />
        </Suspense>
      )}
    </>
  )
})

const ConnectedAppearanceFrame = memo(function ConnectedAppearanceFrame({
  rootRef,
  themeToken,
  fullscreen,
  className,
  children,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>
  themeToken?: HostThemeToken
  fullscreen?: boolean
  className?: string
  children: ReactNode
}) {
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null)
  const { locale, themeMode } = useChartEditorStore(
    useShallow((s) => ({
      locale: s.locale,
      themeMode: s.themeMode,
    })),
  )
  const setLocale = useChartEditorStore((s) => s.setLocale)
  const styleVars = useMemo(() => buildShadcnStyleVars(themeToken), [themeToken])

  return (
    <I18nProvider locale={locale} onLocaleChange={setLocale}>
      <TooltipProvider delayDuration={300}>
        <div
          ref={rootRef}
          data-fullscreen={fullscreen ? 'true' : undefined}
          className={cn(
            'vbi-ce relative h-full w-full min-h-0 min-w-0',
            themeMode === 'dark' && 'vbi-ce-dark dark',
            className,
            fullscreen && 'fixed inset-0 z-[1000] h-dvh w-screen',
          )}
          data-theme={themeMode}
          style={styleVars}
        >
          <PortalContainerProvider value={portalEl}>{children}</PortalContainerProvider>
          <div ref={setPortalEl} data-vbi-ce-portal />
        </div>
      </TooltipProvider>
    </I18nProvider>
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
  /** Hide the toolbar light/dark theme toggle. */
  hideTheme?: boolean
  /** Controlled or initial UI & chart locale (8 languages supported). */
  locale?: ChartEditorLocale
  /** Controlled mode ('view' preview or 'edit' workbench). */
  mode?: ChartEditorMode
  /** Initial mode when uncontrolled (defaults to 'edit'). */
  defaultMode?: ChartEditorMode
  /** Callback when switching between 'view' and 'edit' modes. */
  onModeChange?: (mode: ChartEditorMode) => void
  /** Controlled or initial light/dark appearance mode. */
  theme?: ThemeMode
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

function usePageFullscreen(targetRef: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setActive(false)
    }
  }, [enabled])

  useEffect(() => {
    if (!active) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const openOverlay = targetRef.current?.querySelector(
        '[data-state="open"][role="dialog"], [data-state="open"][role="menu"], [data-state="open"][role="listbox"]',
      )
      if (openOverlay) return
      event.preventDefault()
      setActive(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [active, targetRef])

  const toggle = useCallback(() => {
    if (!enabled) return
    setActive((value) => !value)
  }, [enabled])

  return {
    active,
    toggle,
  }
}

function DatasetStatusFallback({ border, error, onRetry }: { border: boolean; error?: Error; onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'h-full w-full bg-shell text-foreground',
        border && 'rounded-xl border border-black/[0.08] dark:border-white/[0.08]',
      )}
    >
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

const ChartEditorInner = memo(function ChartEditorInner({
  builder,
  mode,
  border,
  hideLocale,
  hideTheme,
  fields,
  dataset,
  datasetError,
  onRetryDataset,
  onImportDataset,
  session,
  fullscreenActive,
  onToggleFullscreen,
  onModeChange,
}: {
  builder?: VBIChartBuilder
  mode: ChartEditorMode
  border: boolean
  hideLocale: boolean
  hideTheme: boolean
  fields: SourceField[]
  dataset?: LoadedDataset
  datasetError?: Error
  onRetryDataset: () => void
  onImportDataset: (next: LoadedDataset) => void
  session: ChartSession
  fullscreenActive: boolean
  onToggleFullscreen: () => void
  onModeChange: (mode: ChartEditorMode) => void
}) {
  const { t } = useTranslation()
  const isView = mode === 'view'

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (isView || event.defaultPrevented) return
      const target = event.target instanceof Element ? event.target : null
      if (!target || !event.currentTarget.contains(target)) return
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
    [isView, session],
  )

  const preview = useMemo(() => <ConnectedQueryPreview />, [])

  const toolbarActions = useMemo(
    () => (
      <div className='flex items-center gap-1'>
        {isView ? (
          <Button
            type='button'
            variant='outline'
            size='xs'
            data-testid='mode-toggle-edit'
            onClick={() => onModeChange('edit')}
            className='h-7 gap-1.5 px-2.5 text-xs font-medium'
          >
            <Pencil className='size-3 shrink-0' strokeWidth={1.7} />
            <span>{t('edit')}</span>
          </Button>
        ) : (
          <Button
            type='button'
            variant='ghost'
            size='xs'
            data-testid='mode-toggle-view'
            onClick={() => onModeChange('view')}
            className='h-7 gap-1.5 px-2 text-xs font-normal text-muted-foreground hover:text-foreground'
          >
            <Eye className='size-3.5 shrink-0' strokeWidth={1.6} />
            <span>{t('sql_vq_preview')}</span>
          </Button>
        )}
        <ConnectedToolbarMenu
          canImportCsv={!builder}
          isView={isView}
          onImportDataset={onImportDataset}
          hideLocale={hideLocale}
          hideTheme={hideTheme}
          fullscreenActive={fullscreenActive}
          onToggleFullscreen={onToggleFullscreen}
        />
      </div>
    ),
    [builder, isView, onImportDataset, hideLocale, hideTheme, fullscreenActive, onToggleFullscreen, onModeChange, t],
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

  return (
    <div
      tabIndex={-1}
      data-testid={isView ? 'vbi-chart-editor-view' : 'vbi-chart-editor'}
      data-mode={mode}
      data-fullscreen={fullscreenActive ? 'true' : undefined}
      className={cn(
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-shell text-foreground outline-none',
        border && !fullscreenActive && 'rounded-xl border border-black/[0.08] dark:border-white/[0.08]',
      )}
      onKeyDown={handleKeyDown}
    >
      {runner}
      <ConnectedWorkbench fields={fields} mode={mode} toolbarActions={toolbarActions}>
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
  locale: localeProp = DEFAULT_LOCALE,
  mode: modeProp,
  defaultMode = 'edit',
  onModeChange,
  theme: themeProp = 'light',
  chartTheme,
  themeToken,
  initialDataset,
  className,
}: ChartEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [internalMode, setInternalMode] = useState<ChartEditorMode>(modeProp ?? defaultMode)
  useEffect(() => {
    if (modeProp !== undefined) {
      setInternalMode(modeProp)
    }
  }, [modeProp])
  const activeMode = modeProp !== undefined && onModeChange ? modeProp : internalMode
  const handleModeChange = useCallback(
    (next: ChartEditorMode) => {
      setInternalMode(next)
      onModeChange?.(next)
    },
    [onModeChange],
  )
  const fullscreen = usePageFullscreen(rootRef, true)
  const normalizedLocale = normalizeLocale(localeProp)

  // Load dataset in standalone mode (when no external builder is passed)
  const [datasetRetry, setDatasetRetry] = useState(0)
  const [datasetSource, setDatasetSource] = useState<'demo' | 'custom'>(() => (initialDataset ? 'custom' : 'demo'))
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
          setDatasetSource('demo')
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
    return createChartSession(
      datasetSource === 'demo'
        ? createSupermarketDemoConfig(localDataset.fields)
        : initialConfig(localDataset.fields, localDataset.rows),
    )
  }, [builder, datasetSource, localDataset])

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
  const handleImportDataset = useCallback((next: LoadedDataset) => {
    setDatasetSource('custom')
    setLocalDataset(next)
  }, [])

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
      chartTheme,
    })
  }, [store, normalizedLocale, themeProp, chartTheme])

  const fallbackStyleVars = useMemo(() => buildShadcnStyleVars(themeToken), [themeToken])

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
      <ConnectedAppearanceFrame
        rootRef={rootRef}
        themeToken={themeToken}
        fullscreen={fullscreen.active}
        className={className}
      >
        <ChartEditorInner
          builder={builder}
          mode={activeMode}
          border={border}
          hideLocale={hideLocale}
          hideTheme={hideTheme}
          fields={fields}
          dataset={localDataset}
          datasetError={datasetError}
          onRetryDataset={handleRetryDataset}
          onImportDataset={handleImportDataset}
          session={session}
          fullscreenActive={fullscreen.active}
          onToggleFullscreen={fullscreen.toggle}
          onModeChange={handleModeChange}
        />
      </ConnectedAppearanceFrame>
    </ChartEditorStoreProvider>
  )
}
