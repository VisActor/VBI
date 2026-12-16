import type { VBIChartBuilder } from '@visactor/vbi'
import type { DatasetColumn } from '@visactor/vquery'
import { Maximize2, Minimize2, Upload } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import { QueryActions } from './QueryActions'
import { QueryPreview } from './QueryPreview'
import type { ReadChartPng } from './chartImage'
import { type ChartSession, createChartSession } from './chartSession'
import { CsvImportDialog } from './components/CsvImportDialog'
import { LocaleSwitcher } from './components/LocaleSwitcher'
import { ErrorBlock, LoadingPlaceholder } from './components/ResultStates'
import { ThemeCustomizer } from './components/ThemeCustomizer'
import { Button } from './components/ui/button'
import { PortalContainerProvider } from './components/ui/portal-context'
import { Separator } from './components/ui/separator'
import { SimpleTooltip } from './components/ui/simple-tooltip'
import { VisualQueryEditor } from './editor/VisualQueryEditor'
import { type ChartEditorLocale, DEFAULT_LOCALE, I18nProvider, normalizeLocale, useTranslation } from './i18n'
import { cn } from './lib/utils'
import { type LoadedDataset, loadSupermarketDataset, normalizeCsvRows } from './query/localDataset'
import { initialConfig, type SourceField } from './query/model'
import type { QueryOutput } from './query/protocol'
import { inferFields, schemaToSourceFields } from './query/sourceFields'
import './styles/shadcn.css'
import {
  buildShadcnStyleVars,
  type HostThemeToken,
  resolveShadcnChartTheme,
  type ShadcnRadius,
  type ShadcnThemePreset,
  type ThemeMode,
} from './theme/shadcnThemes'
import { useVisualQuery } from './useVisualQuery'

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

function ChartEditorInner({
  builder,
  mode,
  border,
  hideLocale,
  hideTheme,
  showThemePresets,
  locale,
  onLocaleChange,
  themeMode,
  onThemeModeChange,
  themePreset,
  onThemePresetChange,
  radius,
  onRadiusChange,
  syncChart,
  onSyncChartChange,
  chartTheme,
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
  locale: ChartEditorLocale
  onLocaleChange: (locale: ChartEditorLocale) => void
  themeMode: ThemeMode
  onThemeModeChange: (mode: ThemeMode) => void
  themePreset: ShadcnThemePreset
  onThemePresetChange: (preset: ShadcnThemePreset) => void
  radius: ShadcnRadius
  onRadiusChange: (radius: ShadcnRadius) => void
  syncChart: boolean
  onSyncChartChange: (sync: boolean) => void
  chartTheme?: string
  fields: SourceField[]
  dataset?: LoadedDataset
  datasetError?: Error
  onRetryDataset: () => void
  onImportDataset: (next: LoadedDataset) => void
  session: ChartSession
  rootRef: React.RefObject<HTMLDivElement | null>
}) {
  const { t } = useTranslation()
  const [csvOpen, setCsvOpen] = useState(false)
  const fullscreen = useFullscreen(rootRef, mode === 'edit')

  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot)

  const resolvedChartTheme = useMemo(
    () => resolveShadcnChartTheme(themeMode, themePreset, syncChart, chartTheme),
    [themeMode, themePreset, syncChart, chartTheme],
  )

  const query = useVisualQuery(
    fields,
    dataset?.rows,
    snapshot.config,
    themeMode,
    locale,
    builder,
    datasetError ? { error: datasetError, retry: onRetryDataset } : undefined,
  )

  const canvas = query.canvas
  const [image, setImage] = useState<{ seed: QueryOutput['seed']; read: ReadChartPng } | null>(null)
  const onExportReady = useCallback(
    (read: ReadChartPng | null) => setImage(read && canvas ? { seed: canvas, read } : null),
    [canvas],
  )

  const preview = (
    <QueryPreview
      query={query}
      theme={themeMode}
      chartTheme={resolvedChartTheme}
      locale={locale}
      onExportReady={onExportReady}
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
        <div className='min-h-0 flex-1 p-2'>{preview}</div>
      </div>
    )
  }

  const showThemeControl = !hideTheme || showThemePresets

  return (
    <div
      tabIndex={-1}
      data-testid='vbi-chart-editor'
      className={cn(
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground outline-none',
        border && !fullscreen.active && 'rounded-lg border border-border',
        fullscreen.fallback && 'fixed inset-0 z-50 rounded-none border-0',
      )}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return
        const target = event.target instanceof Element ? event.target : null
        if (!target || !event.currentTarget.contains(target)) return
        if (fullscreen.fallback && event.key === 'Escape') {
          event.preventDefault()
          fullscreen.exitFallback()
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
      }}
    >
      <VisualQueryEditor
        fields={fields}
        config={snapshot.config}
        canUndo={snapshot.canUndo}
        canRedo={snapshot.canRedo}
        undo={session.undo}
        redo={session.redo}
        searchFilterValues={query.searchFilterValues}
        changeChartType={session.changeChartType}
        onChange={session.edit}
        toolbarActions={
          <>
            {!builder && (
              <SimpleTooltip content={t('sql_vq_import_csv')} side='bottom'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  className='size-7 text-muted-foreground hover:text-foreground'
                  aria-label={t('sql_vq_import_csv')}
                  onClick={() => setCsvOpen(true)}
                >
                  <Upload className='size-3.5 stroke-[1.5]' />
                </Button>
              </SimpleTooltip>
            )}
            <QueryActions
              config={snapshot.config}
              output={query.output}
              readPng={image && image.seed === query.output?.seed ? image.read : null}
            />
            {(!hideLocale || showThemeControl) && (
              <Separator orientation='vertical' className='mx-1 data-[orientation=vertical]:h-4' />
            )}
            {!hideLocale && <LocaleSwitcher value={locale} onChange={onLocaleChange} />}
            {showThemeControl && (
              <ThemeCustomizer
                mode={themeMode}
                preset={themePreset}
                radius={radius}
                syncChart={syncChart}
                showModeToggle={!hideTheme}
                onModeChange={onThemeModeChange}
                onPresetChange={onThemePresetChange}
                onRadiusChange={onRadiusChange}
                onSyncChartChange={onSyncChartChange}
              />
            )}
            <SimpleTooltip
              content={t(fullscreen.active ? 'sql_results_exit_fullscreen' : 'sql_results_enter_fullscreen')}
              side='bottom'
            >
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className='size-7 text-muted-foreground hover:text-foreground'
                aria-label={t(fullscreen.active ? 'sql_results_exit_fullscreen' : 'sql_results_enter_fullscreen')}
                onClick={() => void fullscreen.toggle()}
              >
                {fullscreen.active ? (
                  <Minimize2 className='size-3.5 stroke-[1.5]' />
                ) : (
                  <Maximize2 className='size-3.5 stroke-[1.5]' />
                )}
              </Button>
            </SimpleTooltip>
          </>
        }
      >
        {preview}
      </VisualQueryEditor>
      {!builder && <CsvImportDialog open={csvOpen} onOpenChange={setCsvOpen} onImport={onImportDataset} />}
    </div>
  )
}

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
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null)
  const [locale, setLocale] = useState<ChartEditorLocale>(() => normalizeLocale(localeProp))
  const [themeMode, setThemeMode] = useState<ThemeMode>(themeProp)
  const [themePreset, setThemePreset] = useState<ShadcnThemePreset>(initialPreset)
  const [radius, setRadius] = useState<ShadcnRadius>(initialRadius)
  const [syncChart, setSyncChart] = useState<boolean>(true)

  useEffect(() => {
    setLocale(normalizeLocale(localeProp))
  }, [localeProp])

  useEffect(() => {
    setThemeMode(themeProp)
  }, [themeProp])

  useEffect(() => {
    setThemePreset(initialPreset)
  }, [initialPreset])

  useEffect(() => {
    setRadius(initialRadius)
  }, [initialRadius])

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

  useEffect(() => {
    return () => {
      session?.destroy()
    }
  }, [session])

  const styleVars = useMemo(() => buildShadcnStyleVars(radius, themeToken), [radius, themeToken])

  const rootClasses = cn(
    'vbi-ce relative h-full w-full min-h-0 min-w-0',
    themeMode === 'dark' && 'vbi-ce-dark dark',
    className,
  )

  return (
    <I18nProvider locale={locale} onLocaleChange={setLocale}>
      <div
        ref={rootRef}
        className={rootClasses}
        data-theme={themeMode}
        data-shadcn-theme={themePreset}
        style={styleVars}
      >
        <PortalContainerProvider value={portalEl}>
          {!session ? (
            <DatasetStatusFallback border={border} error={datasetError} onRetry={() => setDatasetRetry((n) => n + 1)} />
          ) : (
            <ChartEditorInner
              builder={builder}
              mode={mode}
              border={border}
              hideLocale={hideLocale}
              hideTheme={hideTheme}
              showThemePresets={showThemePresets}
              locale={locale}
              onLocaleChange={setLocale}
              themeMode={themeMode}
              onThemeModeChange={setThemeMode}
              themePreset={themePreset}
              onThemePresetChange={setThemePreset}
              radius={radius}
              onRadiusChange={setRadius}
              syncChart={syncChart}
              onSyncChartChange={setSyncChart}
              chartTheme={chartTheme}
              fields={fields}
              dataset={localDataset}
              datasetError={datasetError}
              onRetryDataset={() => setDatasetRetry((n) => n + 1)}
              onImportDataset={(next) => setLocalDataset(next)}
              session={session}
              rootRef={rootRef}
            />
          )}
        </PortalContainerProvider>
        <div ref={setPortalEl} data-vbi-ce-portal />
      </div>
    </I18nProvider>
  )
}
