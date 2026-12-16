import {
  getMissingRequiredChannels,
  getRecommendedDimensionEncodingsForChartType,
  getRecommendedMeasureEncodingsForChartType,
  getSupportedAggregatesForFieldType,
} from '@visactor/vbi'
import { chartBindings, dateGrain, type QueryConfig, type SourceField } from '../query/model'

export type Dimension = QueryConfig['dimensions'][number]
export type Measure = QueryConfig['measures'][number]
export type Binding = Dimension | Measure
export type BindingPatch = Partial<
  Pick<Binding, 'alias' | 'encoding' | 'sort' | 'aggregate'> & Pick<Measure, 'format' | 'where'>
>
export type Role = 'dimensions' | 'measures'
export type FilterRole = 'whereFilter' | 'havingFilter'
export type Shelf = Role | FilterRole
export type SourceDrag = { fieldId: string; from?: Shelf; bindingId?: string }

export function placeBefore<T extends { id: string }>(items: T[], node: T, before?: string): T[] {
  const from = items.indexOf(node)
  if (from !== -1 && node.id === before) {
    return items
  }
  const next = items.slice()
  if (from !== -1) {
    next.splice(from, 1)
  }
  const anchor = next.findIndex((item) => item.id === before)
  const to = anchor === -1 ? next.length : anchor
  if (from === to) {
    return items
  }
  next.splice(to, 0, node)
  return next
}

export function aggregates(field: SourceField) {
  const supported = getSupportedAggregatesForFieldType(field.type).measure
  if (field.type === 'number') {
    return ['sum', ...supported.filter((func) => func !== 'sum')] as const
  }
  return supported
}

export function bindingId(prefix: string) {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replaceAll('-', '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}_${raw}`
}

function nextProjectionId(config: QueryConfig, prefix: 'd' | 'm') {
  const used = new Set(chartBindings(config).map((node) => node.id))
  let index = 1
  while (used.has(prefix + index)) {
    index++
  }
  return prefix + index
}

export function missingChartChannel(config: QueryConfig) {
  const missing = getMissingRequiredChannels(config.chartType, config)
  if (missing.dimensions.length) {
    return { role: 'dimensions' as const, channel: missing.dimensions[0] }
  }
  if (missing.measures.length) {
    return { role: 'measures' as const, channel: missing.measures[0] }
  }
  return undefined
}

export function withoutBinding(config: QueryConfig, from: Shelf | 'calculations', id: string): QueryConfig {
  if (from === 'calculations') {
    return {
      ...config,
      calculations: config.calculations.filter((node) => node.id !== id),
    }
  }
  if (from === 'havingFilter' || from === 'whereFilter') {
    const group = config[from]
    return {
      ...config,
      [from]: {
        ...group,
        conditions: group.conditions.filter((node) => node.id !== id),
      },
    }
  }
  return {
    ...config,
    [from]: config[from].filter((node) => node.id !== id),
    calculations: config.calculations.filter((node) => !node.expr.match(/[a-z_][a-z0-9_]*/gi)?.includes(id)),
  }
}

export function putBinding<R extends Role>(
  config: QueryConfig,
  field: SourceField,
  role: R,
  {
    source,
    before,
    encoding,
  }: {
    source?: SourceDrag
    before?: string
    encoding?: QueryConfig[R][number]['encoding']
  } = {},
): QueryConfig {
  if (source?.from === role && source.bindingId === before) {
    return config
  }
  const old = source?.from === role ? config[role].find((node) => node.id === source.bindingId) : undefined
  const next = !old && source?.from && source.bindingId ? withoutBinding(config, source.from, source.bindingId) : config
  const binding: Binding =
    old ??
    (role === 'measures'
      ? {
          id: nextProjectionId(config, 'm'),
          field: field.id,
          alias: field.name,
          aggregate: { func: aggregates(field)[0] },
          encoding:
            (encoding as Measure['encoding']) ??
            getRecommendedMeasureEncodingsForChartType(next.chartType, next.measures.length + 1).at(-1),
        }
      : {
          id: nextProjectionId(config, 'd'),
          field: field.id,
          alias: field.name,
          encoding:
            (encoding as Dimension['encoding']) ??
            getRecommendedDimensionEncodingsForChartType(next.chartType, next.dimensions.length + 1).at(-1),
          ...(dateGrain(field) ? { aggregate: dateGrain(field) } : {}),
        })
  const bindings = placeBefore<Binding>(next[role], binding, before)
  return bindings === next[role] ? next : { ...next, [role]: bindings }
}

export function setFieldSelected(
  config: QueryConfig,
  field: SourceField,
  role: Role,
  selected: boolean,
  selectedId?: string,
): QueryConfig {
  const bindings = config[role]
  if (selected) {
    return bindings.some((node) => node.field === field.id) ? config : putBinding(config, field, role)
  }
  return selectedId && bindings.some((node) => node.id === selectedId && node.field === field.id)
    ? withoutBinding(config, role, selectedId)
    : config
}

export function updateBinding(config: QueryConfig, role: Role, id: string, patch: BindingPatch): QueryConfig {
  return {
    ...config,
    [role]: config[role].map((node) => (node.id === id ? { ...node, ...patch } : node)),
  }
}
