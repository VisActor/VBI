import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'

import { type ChartEditorLocale, DEFAULT_LOCALE } from '../i18n'
import type { QueryConfig } from '../query/model'
import type { QueryOutput, SearchFilterValues, VisualQueryResult } from '../query/protocol'
import {
  resolveShadcnChartTheme,
  type ShadcnRadius,
  type ShadcnThemePreset,
  type ThemeMode,
} from '../theme/shadcnThemes'
import type { ReadChartPng } from './chartImage'
import type { ChartSession } from './chartSession'

export interface ChartEditorAppearance {
  locale: ChartEditorLocale
  themeMode: ThemeMode
  themePreset: ShadcnThemePreset
  radius: ShadcnRadius
  syncChart: boolean
  chartTheme?: string
}

export interface ChartEditorState extends ChartEditorAppearance {
  // Derived chart theme name for VSeed/QueryCanvas
  resolvedChartTheme: string

  // Reactive projection of ChartSession (VBIChartBuilder remains the single source of truth)
  config: QueryConfig
  canUndo: boolean
  canRedo: boolean

  // Reactive projection of useVisualQuery + QueryCanvas export readiness
  query: VisualQueryResult
  searchFilterValues: SearchFilterValues | undefined
  activeOutput: QueryOutput | undefined
  readPng: ReadChartPng | null
  exportReadPng: ReadChartPng | null

  // Stable instance-bound actions
  edit: ChartSession['edit']
  changeChartType: ChartSession['changeChartType']
  undo: ChartSession['undo']
  redo: ChartSession['redo']
  syncSession: (snapshot: ReturnType<ChartSession['getSnapshot']>) => void
  setQuery: (query: VisualQueryResult) => void
  setReadPng: (readPng: ReadChartPng | null) => void
  setLocale: (locale: ChartEditorLocale) => void
  setThemeMode: (themeMode: ThemeMode) => void
  setThemePreset: (themePreset: ShadcnThemePreset) => void
  setRadius: (radius: ShadcnRadius) => void
  setSyncChart: (syncChart: boolean) => void
  syncAppearance: (patch: Partial<ChartEditorAppearance>) => void
}

export type ChartEditorStoreApi = StoreApi<ChartEditorState>

const DEFAULT_APPEARANCE: ChartEditorAppearance = {
  locale: DEFAULT_LOCALE,
  themeMode: 'light',
  themePreset: 'mauve',
  radius: 0.625,
  syncChart: true,
  chartTheme: undefined,
}

function deriveActiveOutput(query: VisualQueryResult): QueryOutput | undefined {
  if (query.output) {
    return query.output
  }
  if (query.hasFields && !query.error && query.canvas) {
    return { seed: query.canvas }
  }
  return undefined
}

export function createChartEditorStore(
  session: ChartSession,
  initialQuery: VisualQueryResult,
  initialAppearance?: Partial<ChartEditorAppearance>,
): ChartEditorStoreApi {
  const initialSnapshot = session.getSnapshot()
  const initialActiveOutput = deriveActiveOutput(initialQuery)
  const appearance: ChartEditorAppearance = { ...DEFAULT_APPEARANCE, ...initialAppearance }

  const patchAppearance = (state: ChartEditorState, patch: Partial<ChartEditorAppearance>) => {
    const locale = patch.locale ?? state.locale
    const themeMode = patch.themeMode ?? state.themeMode
    const themePreset = patch.themePreset ?? state.themePreset
    const radius = patch.radius ?? state.radius
    const syncChart = patch.syncChart ?? state.syncChart
    const chartTheme = 'chartTheme' in patch ? patch.chartTheme : state.chartTheme
    if (
      locale === state.locale &&
      themeMode === state.themeMode &&
      themePreset === state.themePreset &&
      radius === state.radius &&
      syncChart === state.syncChart &&
      chartTheme === state.chartTheme
    ) {
      return state
    }
    return {
      locale,
      themeMode,
      themePreset,
      radius,
      syncChart,
      chartTheme,
      resolvedChartTheme: resolveShadcnChartTheme(themeMode, themePreset, syncChart, chartTheme),
    }
  }

  return createStore<ChartEditorState>((set) => ({
    ...appearance,
    resolvedChartTheme: resolveShadcnChartTheme(
      appearance.themeMode,
      appearance.themePreset,
      appearance.syncChart,
      appearance.chartTheme,
    ),
    config: initialSnapshot.config,
    canUndo: initialSnapshot.canUndo,
    canRedo: initialSnapshot.canRedo,
    query: initialQuery,
    searchFilterValues: initialQuery.searchFilterValues,
    activeOutput: initialActiveOutput,
    readPng: null,
    exportReadPng: null,

    edit: session.edit,
    changeChartType: session.changeChartType,
    undo: session.undo,
    redo: session.redo,

    syncSession: (snapshot) =>
      set((state) => {
        if (
          state.config === snapshot.config &&
          state.canUndo === snapshot.canUndo &&
          state.canRedo === snapshot.canRedo
        ) {
          return state
        }
        return {
          config: snapshot.config,
          canUndo: snapshot.canUndo,
          canRedo: snapshot.canRedo,
        }
      }),

    setQuery: (nextQuery) =>
      set((state) => {
        if (state.query === nextQuery) {
          return state
        }
        const activeOutput = deriveActiveOutput(nextQuery)
        const exportReadPng = activeOutput?.seed.dataset?.length ? state.readPng : null
        return {
          query: nextQuery,
          searchFilterValues: nextQuery.searchFilterValues,
          activeOutput,
          exportReadPng,
        }
      }),

    setReadPng: (nextReadPng) =>
      set((state) => {
        if (state.readPng === nextReadPng) {
          return state
        }
        const exportReadPng = state.activeOutput?.seed.dataset?.length ? nextReadPng : null
        return {
          readPng: nextReadPng,
          exportReadPng,
        }
      }),

    setLocale: (locale) => set((state) => patchAppearance(state, { locale })),
    setThemeMode: (themeMode) => set((state) => patchAppearance(state, { themeMode })),
    setThemePreset: (themePreset) => set((state) => patchAppearance(state, { themePreset })),
    setRadius: (radius) => set((state) => patchAppearance(state, { radius })),
    setSyncChart: (syncChart) => set((state) => patchAppearance(state, { syncChart })),
    syncAppearance: (patch) => set((state) => patchAppearance(state, patch)),
  }))
}

const ChartEditorStoreContext = createContext<ChartEditorStoreApi | null>(null)

export function ChartEditorStoreProvider({
  store,
  session,
  children,
}: {
  store: ChartEditorStoreApi
  session: ChartSession
  children: ReactNode
}) {
  useEffect(() => {
    const sync = () => store.getState().syncSession(session.getSnapshot())
    sync()
    return session.subscribe(sync)
  }, [store, session])

  return <ChartEditorStoreContext.Provider value={store}>{children}</ChartEditorStoreContext.Provider>
}

export function useChartEditorStoreApi(): ChartEditorStoreApi {
  const store = useContext(ChartEditorStoreContext)
  if (!store) {
    throw new Error('useChartEditorStore must be used within ChartEditorStoreProvider')
  }
  return store
}

export function useChartEditorStore<T>(selector: (state: ChartEditorState) => T): T {
  const store = useChartEditorStoreApi()
  return useStore(store, selector)
}
