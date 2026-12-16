import { createVBI, type VBIChartBuilder } from '@visactor/vbi'
import equal from 'fast-deep-equal'
import { chartRowLimit, hasUniqueBindingIds, pickChartConfig, type QueryConfig } from '../query/model'

export interface ChartSession {
  builder: VBIChartBuilder
  owned: boolean
  getSnapshot: () => { config: QueryConfig; canUndo: boolean; canRedo: boolean }
  subscribe: (listener: () => void) => () => void
  edit: (update: QueryConfig | ((current: QueryConfig) => QueryConfig)) => void
  changeChartType: (type: QueryConfig['chartType']) => void
  undo: () => void
  redo: () => void
  destroy: () => void
}

export function createChartSession(source: QueryConfig | VBIChartBuilder): ChartSession {
  const owned = !('doc' in source && 'chartType' in source)
  const builder: VBIChartBuilder = owned
    ? (() => {
        const vbi = createVBI()
        const initial = source as QueryConfig
        return vbi.chart.create({
          ...vbi.chart.createEmpty('chart-editor'),
          ...structuredClone(initial),
          limit: chartRowLimit(initial.limit),
        })
      })()
    : (source as VBIChartBuilder)

  const listeners = new Set<() => void>()
  let snapshot = {
    config: pickChartConfig(builder.build() as Partial<QueryConfig>),
    canUndo: builder.undoManager.canUndo(),
    canRedo: builder.undoManager.canRedo(),
  }
  let destroyed = false

  const reuseUnchangedSlices = (previous: QueryConfig, next: QueryConfig): QueryConfig => {
    const dimensions = equal(next.dimensions, previous.dimensions) ? previous.dimensions : next.dimensions
    const measures = equal(next.measures, previous.measures) ? previous.measures : next.measures
    const calculations = equal(next.calculations, previous.calculations) ? previous.calculations : next.calculations
    const whereFilter = equal(next.whereFilter, previous.whereFilter) ? previous.whereFilter : next.whereFilter
    const havingFilter = equal(next.havingFilter, previous.havingFilter) ? previous.havingFilter : next.havingFilter
    if (
      dimensions === previous.dimensions &&
      measures === previous.measures &&
      calculations === previous.calculations &&
      whereFilter === previous.whereFilter &&
      havingFilter === previous.havingFilter &&
      next.chartType === previous.chartType &&
      next.queryMode === previous.queryMode &&
      next.limit === previous.limit
    ) {
      return previous
    }
    return {
      ...next,
      dimensions,
      measures,
      calculations,
      whereFilter,
      havingFilter,
    }
  }

  const syncSnapshot = () => {
    const candidate = pickChartConfig(builder.build() as Partial<QueryConfig>)
    const canUndo = builder.undoManager.canUndo()
    const canRedo = builder.undoManager.canRedo()
    const config = reuseUnchangedSlices(snapshot.config, candidate)
    if (config === snapshot.config && snapshot.canUndo === canUndo && snapshot.canRedo === canRedo) {
      return
    }
    snapshot = { config, canUndo, canRedo }
    for (const listener of listeners) {
      listener()
    }
  }

  let stopBuilder: (() => void) | undefined

  const attachBuilder = () => {
    if (stopBuilder || destroyed) {
      return
    }
    stopBuilder = builder.subscribe(({ dsl, canUndo, canRedo }) => {
      const candidate = pickChartConfig(dsl as Partial<QueryConfig>)
      const config = reuseUnchangedSlices(snapshot.config, candidate)
      if (config === snapshot.config && snapshot.canUndo === canUndo && snapshot.canRedo === canRedo) {
        return
      }
      snapshot = { config, canUndo, canRedo }
      for (const listener of listeners) {
        listener()
      }
    })
  }

  const detachBuilder = () => {
    stopBuilder?.()
    stopBuilder = undefined
  }

  const edit: ChartSession['edit'] = (update) => {
    if (destroyed) {
      return
    }
    const current = snapshot.config
    const desired = typeof update === 'function' ? update(structuredClone(current)) : structuredClone(update)
    const next = { ...desired, limit: chartRowLimit(desired.limit) }
    if (equal(current, next)) {
      return
    }
    if (!hasUniqueBindingIds(next)) {
      throw new Error('Chart field IDs must be unique')
    }
    const typeChanged = current.chartType !== next.chartType
    const document = {
      ...builder.build(),
      ...next,
      chartType: typeChanged ? current.chartType : next.chartType,
    }
    if (typeChanged) {
      builder.transact(() => {
        builder.replaceDSL(document)
        builder.chartType.changeChartType(next.chartType)
      })
    } else {
      builder.replaceDSL(document)
    }
    syncSnapshot()
  }

  return {
    builder,
    owned,
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      if (destroyed) {
        return () => {}
      }
      if (listeners.size === 0) {
        attachBuilder()
      }
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          detachBuilder()
        }
      }
    },
    edit,
    changeChartType: (type) => {
      if (!destroyed && snapshot.config.chartType !== type) {
        builder.chartType.changeChartType(type)
        syncSnapshot()
      }
    },
    undo: () => {
      if (!destroyed) {
        builder.undoManager.undo()
        syncSnapshot()
      }
    },
    redo: () => {
      if (!destroyed) {
        builder.undoManager.redo()
        syncSnapshot()
      }
    },
    destroy: () => {
      if (destroyed) {
        return
      }
      destroyed = true
      detachBuilder()
      listeners.clear()
      if (owned) {
        builder.doc.destroy()
      }
    },
  }
}
