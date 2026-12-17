import { ChevronDown, Columns3, Filter, Plus, Redo2, Undo2, X } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { Button } from '../components/ui/button'
import { Separator } from '../components/ui/separator'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { FilterExpressionPreview, formatFilterGroupSummary, isFilterTreeGroup } from '../filter-tree'
import { ChartPicker } from '../visual-query/ChartPicker'
import { IconAction } from '../visual-query/Controls'
import { FieldIcon, fieldTone } from '../visual-query/FieldIcon'
import { FieldList, FieldPicker } from '../visual-query/FieldList'
import { type FieldType, FieldTypeFilter } from '../visual-query/FieldTypeFilter'
import { BindingShelf, FilterOverlays, FilterShelf, useFilterOverlays } from '../visual-query/QueryShelves'
import { WorkbenchLayout } from '../visual-query/VisualQueryEditor'
import styles from '../visual-query/editor.module.css'
import { filterLabel } from '../visual-query/filter-labels'
import type { FilterNode } from '../visual-query/filter-model'
import {
  type FilterRole,
  type Measure,
  missingChartChannel,
  putBinding,
  type Role,
  setFieldSelected,
  withoutBinding,
} from '../visual-query/model'
import { shelfChipClass } from '../visual-query/shelfChip'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { sourceFieldRole } from '../query/sourceFields'
import { ChartRowLimit } from './ChartRowLimit'
import { useChartEditorStore, useChartEditorStoreApi } from './chartEditorStore'

const ConnectedChartPicker = memo(function ConnectedChartPicker() {
  const chartType = useChartEditorStore((s) => s.config.chartType)
  const changeChartType = useChartEditorStore((s) => s.changeChartType)
  return <ChartPicker value={chartType} onChange={changeChartType} />
})

const ConnectedUndoRedo = memo(function ConnectedUndoRedo() {
  const { t } = useTranslation()
  const { canUndo, canRedo } = useChartEditorStore(useShallow((s) => ({ canUndo: s.canUndo, canRedo: s.canRedo })))
  const undo = useChartEditorStore((s) => s.undo)
  const redo = useChartEditorStore((s) => s.redo)
  return (
    <>
      <IconAction label={t('sql_vq_undo')} disabled={!canUndo} onClick={undo}>
        <Undo2 className='size-3.5' />
      </IconAction>
      <IconAction label={t('sql_vq_redo')} disabled={!canRedo} onClick={redo}>
        <Redo2 className='size-3.5' />
      </IconAction>
    </>
  )
})

const ConnectedRowLimit = memo(function ConnectedRowLimit() {
  const limit = useChartEditorStore((s) => s.config.limit)
  const edit = useChartEditorStore((s) => s.edit)
  const handleLimitChange = useCallback(
    (nextLimit: number | undefined) => edit((current) => ({ ...current, limit: nextLimit })),
    [edit],
  )
  return <ChartRowLimit value={limit} onChange={handleLimitChange} />
})

const ConnectedFieldSidebar = memo(function ConnectedFieldSidebar({
  visibleFields,
  fieldHeader,
  onChoose,
}: {
  visibleFields: SourceField[]
  fieldHeader: ReactNode
  onChoose: (field: SourceField) => void
}) {
  const activeFieldKey = useChartEditorStore(
    (s) =>
      `${s.config.dimensions.map((d) => d.field).join('\0')}\x01${s.config.measures.map((m) => m.field).join('\0')}`,
  )
  const activeFieldIds = useMemo(() => {
    const ids = new Set<string>()
    for (const part of activeFieldKey.split('\x01')) {
      if (!part) continue
      for (const id of part.split('\0')) {
        if (id) ids.add(id)
      }
    }
    return ids
  }, [activeFieldKey])

  return (
    <>
      {fieldHeader}
      <FieldList fields={visibleFields} onChoose={onChoose} activeFieldIds={activeFieldIds} draggable />
    </>
  )
})

const ConnectedChannelHint = memo(function ConnectedChannelHint({ fields }: { fields: SourceField[] }) {
  const { t } = useTranslation()
  const edit = useChartEditorStore((s) => s.edit)
  const hint = useChartEditorStore(
    useShallow((s) => {
      const missing = missingChartChannel(s.config)
      return missing ? { chartType: s.config.chartType, role: missing.role, channel: missing.channel } : null
    }),
  )
  if (!hint) {
    return null
  }
  const { role, channel, chartType } = hint
  const candidates = role === 'measures' ? fields.filter((f) => f.type === 'number') : fields
  return (
    <div className='mx-3 mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md bg-shell/85 px-2.5 py-1.5 text-xs'>
      <span>
        {t('sql_vq_channel_needed', {
          chart: t(`sql_vq_chart_${chartType}`),
          channel: t(`sql_vq_channel_${channel}`),
        })}
      </span>
      <FieldPicker
        fields={candidates.length ? candidates : fields}
        trigger={
          <Button size='xs' variant='outline' className='h-6 shadow-none'>
            <Plus className='size-3' />
            {t('sql_vq_add_field')}
          </Button>
        }
        onChoose={(field) => edit((current) => putBinding(current, field, role, { encoding: channel }))}
      />
    </div>
  )
})

const ConnectedBindingShelf = memo(function ConnectedBindingShelf({
  role,
  fields,
  fieldsById,
  onOpenMeasureFilters,
}: {
  role: Role
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  onOpenMeasureFilters: (measure: Measure, anchor: HTMLButtonElement) => void
}) {
  const store = useChartEditorStoreApi()
  const items = useChartEditorStore((s) => s.config[role])
  const queryMode = useChartEditorStore((s) => s.config.queryMode)
  const edit = useChartEditorStore((s) => s.edit)
  const liveConfigRef = useMemo(
    () => ({
      get current() {
        return store.getState().config
      },
    }),
    [store],
  )

  return (
    <BindingShelf
      role={role}
      items={items}
      fields={fields}
      fieldsById={fieldsById}
      queryMode={queryMode}
      configRef={liveConfigRef}
      onChange={edit}
      onOpenMeasureFilters={onOpenMeasureFilters}
    />
  )
})

const ConnectedFilterShelf = memo(function ConnectedFilterShelf({
  role,
  fields,
  overlays,
}: {
  role: FilterRole
  fields: SourceField[]
  overlays: ReturnType<typeof useFilterOverlays>
}) {
  const store = useChartEditorStoreApi()
  const group = useChartEditorStore((s) => s.config[role])
  const searchFilterValues = useChartEditorStore((s) => s.searchFilterValues)
  const edit = useChartEditorStore((s) => s.edit)
  const liveConfigRef = useMemo(
    () => ({
      get current() {
        return store.getState().config
      },
    }),
    [store],
  )
  const shelfOpenGroupId = useMemo(
    () =>
      overlays.openGroupId && group.conditions.some((c) => c.id === overlays.openGroupId)
        ? overlays.openGroupId
        : undefined,
    [overlays.openGroupId, group.conditions],
  )

  return (
    <FilterShelf
      role={role}
      group={group}
      fields={fields}
      fieldsById={overlays.fieldsById}
      searchFilterValues={searchFilterValues}
      openGroupId={shelfOpenGroupId}
      draftCondition={role === 'whereFilter' ? overlays.whereDraftCondition : overlays.havingDraftCondition}
      onDraftAnchor={overlays.setDraftAnchor}
      configRef={liveConfigRef}
      onChange={edit}
      onOpenFilterMenu={overlays.openFilterMenu}
      onEditCondition={overlays.handleEditCondition}
      onRemoveCondition={overlays.handleRemoveCondition}
      onAddGroup={overlays.handleAddGroup}
      onEditTree={overlays.handleEditTree}
      onOpenGroup={overlays.handleOpenGroup}
      onUpdateGroup={overlays.handleUpdateGroup}
      onRemoveGroup={overlays.handleRemoveGroup}
      onExpandGroup={overlays.handleExpandGroup}
    />
  )
})

const ConnectedHavingShelf = memo(function ConnectedHavingShelf({
  fields,
  overlays,
}: {
  fields: SourceField[]
  overlays: ReturnType<typeof useFilterOverlays>
}) {
  const isAggregate = useChartEditorStore((s) => s.config.queryMode === 'aggregate')
  return isAggregate ? <ConnectedFilterShelf role='havingFilter' fields={fields} overlays={overlays} /> : null
})

const ConnectedCalculations = memo(function ConnectedCalculations() {
  const { t } = useTranslation()
  const calculations = useChartEditorStore((s) => s.config.calculations)
  const edit = useChartEditorStore((s) => s.edit)
  if (calculations.length === 0) {
    return null
  }
  return (
    <div className='flex flex-wrap items-center gap-1 py-1'>
      {calculations.map((node) => (
        <div key={node.id} className={`${shelfChipClass.container} gap-1 pl-2 text-xs ${fieldTone.measures.chip}`}>
          <span aria-hidden='true' className={`shrink-0 font-serif italic ${fieldTone.measures.ink}`}>
            ƒx
          </span>
          <span className='min-w-0 truncate' title={node.alias}>
            {node.alias}
          </span>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className={shelfChipClass.removeButton}
            aria-label={t('sql_vq_remove', { name: node.alias })}
            onClick={() => edit((current) => withoutBinding(current, 'calculations', node.id))}
          >
            <X className='size-3' strokeWidth={1.5} />
          </Button>
        </div>
      ))}
    </div>
  )
})

const ConnectedShelves = memo(function ConnectedShelves({ fields }: { fields: SourceField[] }) {
  const store = useChartEditorStoreApi()
  const edit = useChartEditorStore((s) => s.edit)
  const searchFilterValues = useChartEditorStore((s) => s.searchFilterValues)
  const getConfig = useCallback(() => store.getState().config, [store])
  const overlays = useFilterOverlays({ fields, getConfig, onChange: edit, searchFilterValues })

  return (
    <div className='min-w-0'>
      <ConnectedBindingShelf
        role='dimensions'
        fields={fields}
        fieldsById={overlays.fieldsById}
        onOpenMeasureFilters={overlays.handleOpenMeasureFilters}
      />
      <ConnectedBindingShelf
        role='measures'
        fields={fields}
        fieldsById={overlays.fieldsById}
        onOpenMeasureFilters={overlays.handleOpenMeasureFilters}
      />
      <ConnectedFilterShelf role='whereFilter' fields={fields} overlays={overlays} />
      <ConnectedHavingShelf fields={fields} overlays={overlays} />
      <ConnectedCalculations />
      <FilterOverlays
        fields={fields}
        getConfig={getConfig}
        onChange={edit}
        searchFilterValues={searchFilterValues}
        state={overlays}
      />
    </div>
  )
})

const ConnectedViewQuickFields = memo(function ConnectedViewQuickFields({
  fields,
  fieldsById,
}: {
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
}) {
  const { t } = useTranslation()
  const edit = useChartEditorStore((s) => s.edit)
  const { dimensions, measures } = useChartEditorStore(
    useShallow((s) => ({
      dimensions: s.config.dimensions,
      measures: s.config.measures,
    })),
  )

  const dimensionFields = useMemo(() => {
    const dims = fields.filter((field) => field.type !== 'number')
    return dims.length > 0 ? dims : fields
  }, [fields])
  const measureFields = useMemo(() => {
    const nums = fields.filter((field) => field.type === 'number')
    return nums.length > 0 ? nums : fields
  }, [fields])

  const activeDimensionIds = useMemo(() => new Set(dimensions.map((item) => item.field)), [dimensions])
  const activeMeasureIds = useMemo(() => new Set(measures.map((item) => item.field)), [measures])

  const primaryDim = dimensions[0]
  const primaryDimField = primaryDim ? fieldsById.get(primaryDim.field) : undefined
  const primaryMeasure = measures[0]
  const primaryMeasureField = primaryMeasure ? fieldsById.get(primaryMeasure.field) : undefined

  const handleToggleDimension = useCallback(
    (field: SourceField) => {
      edit((current) => {
        const existing = current.dimensions.find((item) => item.field === field.id)
        return existing
          ? setFieldSelected(current, field, 'dimensions', false, existing.id)
          : setFieldSelected(current, field, 'dimensions', true)
      })
    },
    [edit],
  )

  const handleToggleMeasure = useCallback(
    (field: SourceField) => {
      edit((current) => {
        const existing = current.measures.find((item) => item.field === field.id)
        return existing
          ? setFieldSelected(current, field, 'measures', false, existing.id)
          : setFieldSelected(current, field, 'measures', true)
      })
    },
    [edit],
  )

  const dimLabel = primaryDim ? primaryDim.alias || primaryDimField?.name || primaryDim.field : t('sql_vq_dimensions')
  const measureLabel = primaryMeasure
    ? `${t(`sql_vq_agg_${primaryMeasure.aggregate.func}`)}(${primaryMeasure.alias || primaryMeasureField?.name || primaryMeasure.field})`
    : t('sql_vq_measures')

  return (
    <div className='flex min-w-0 items-center gap-1'>
      <FieldPicker
        multiple
        fields={dimensionFields}
        activeFieldIds={activeDimensionIds}
        tooltip={t('sql_vq_dimensions')}
        onChoose={handleToggleDimension}
        trigger={
          <Button
            type='button'
            variant='ghost'
            size='xs'
            data-testid='view-dimension-picker'
            aria-label={`${t('sql_vq_dimensions')} · ${dimLabel}`}
            className={cn(
              'h-7 max-w-40 gap-1 rounded-md px-2 text-xs font-normal',
              primaryDim ? fieldTone.dimensions.chip : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {primaryDimField && <FieldIcon field={primaryDimField} role='dimensions' />}
            <span className='min-w-0 truncate'>{dimLabel}</span>
            {dimensions.length > 1 && (
              <span className='shrink-0 rounded bg-black/[0.06] px-1 text-[10px] font-medium tabular-nums dark:bg-white/[0.1]'>
                +{dimensions.length - 1}
              </span>
            )}
            <ChevronDown className='size-3 shrink-0 opacity-60' />
          </Button>
        }
      />
      <FieldPicker
        multiple
        fields={measureFields}
        activeFieldIds={activeMeasureIds}
        tooltip={t('sql_vq_measures')}
        onChoose={handleToggleMeasure}
        trigger={
          <Button
            type='button'
            variant='ghost'
            size='xs'
            data-testid='view-measure-picker'
            aria-label={`${t('sql_vq_measures')} · ${measureLabel}`}
            className={cn(
              'h-7 max-w-44 gap-1 rounded-md px-2 text-xs font-normal',
              primaryMeasure ? fieldTone.measures.chip : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {primaryMeasureField && <FieldIcon field={primaryMeasureField} role='measures' />}
            <span className='min-w-0 truncate'>{measureLabel}</span>
            {measures.length > 1 && (
              <span className='shrink-0 rounded bg-black/[0.06] px-1 text-[10px] font-medium tabular-nums dark:bg-white/[0.1]'>
                +{measures.length - 1}
              </span>
            )}
            <ChevronDown className='size-3 shrink-0 opacity-60' />
          </Button>
        }
      />
    </div>
  )
})

const ConnectedViewFilterSummary = memo(function ConnectedViewFilterSummary({
  fieldsById,
}: {
  fieldsById: Map<string, SourceField>
}) {
  const { t } = useTranslation()
  const { whereFilter, havingFilter } = useChartEditorStore(
    useShallow((s) => ({
      whereFilter: s.config.whereFilter,
      havingFilter: s.config.havingFilter,
    })),
  )

  const chips = useMemo(() => {
    const items: { id: string; text: string }[] = []
    for (const group of [whereFilter, havingFilter]) {
      for (const node of group.conditions) {
        if (isFilterTreeGroup(node)) {
          items.push({ id: node.id, text: formatFilterGroupSummary(node, fieldsById, t) })
        } else {
          const field = fieldsById.get(node.field)
          if (field) {
            items.push({ id: node.id, text: filterLabel(node as FilterNode, field, t) })
          }
        }
      }
    }
    return items
  }, [fieldsById, havingFilter, t, whereFilter])

  if (chips.length === 0) {
    return null
  }

  const visibleChips = chips.slice(0, 2)
  const hiddenCount = chips.length - visibleChips.length
  const tooltipContent = (
    <div className='space-y-2'>
      {whereFilter.conditions.length > 0 && (
        <div className='space-y-1'>
          <div className='text-[10.5px] font-medium text-background/70'>{t('sql_vq_whereFilter')}</div>
          <FilterExpressionPreview variant='tooltip' value={whereFilter} fieldsById={fieldsById} />
        </div>
      )}
      {havingFilter.conditions.length > 0 && (
        <div className='space-y-1'>
          <div className='text-[10.5px] font-medium text-background/70'>{t('sql_vq_havingFilter')}</div>
          <FilterExpressionPreview variant='tooltip' value={havingFilter} fieldsById={fieldsById} />
        </div>
      )}
    </div>
  )

  return (
    <>
      <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
      <SimpleTooltip side='bottom' contentClassName='max-w-80 px-2.5 py-2 text-left' content={tooltipContent}>
        <button
          type='button'
          data-testid='view-filter-summary'
          aria-label={t('sql_vq_whereFilter')}
          className='flex min-w-0 cursor-default items-center gap-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50'
        >
          {visibleChips.map((chip) => (
            <span
              key={chip.id}
              className='inline-flex h-6 max-w-44 items-center gap-1 rounded-full bg-muted/70 px-2 text-xs text-muted-foreground ring-1 ring-border/70'
            >
              <Filter aria-hidden='true' className='size-3 shrink-0 opacity-75' strokeWidth={1.6} />
              <span className='truncate'>{chip.text}</span>
            </span>
          ))}
          {hiddenCount > 0 && (
            <span className='inline-flex h-6 shrink-0 items-center rounded-full bg-muted/70 px-2 text-[11px] font-medium tabular-nums text-muted-foreground ring-1 ring-border/70'>
              +{hiddenCount}
            </span>
          )}
        </button>
      </SimpleTooltip>
    </>
  )
})

export const ConnectedWorkbench = memo(function ConnectedWorkbench({
  fields,
  mode = 'edit',
  toolbarActions,
  children,
}: {
  fields: SourceField[]
  mode?: 'view' | 'edit'
  toolbarActions?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  const edit = useChartEditorStore((s) => s.edit)
  const [fieldType, setFieldType] = useState<FieldType>('all')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const handleCollapseSidebar = useCallback(() => setSidebarCollapsed(true), [])
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])
  const visibleFields = useMemo(
    () => (fieldType === 'all' ? fields : fields.filter((field) => field.type === fieldType)),
    [fieldType, fields],
  )
  const fieldHeader = useMemo(
    () => <FieldTypeFilter value={fieldType} onChange={setFieldType} totalCount={visibleFields.length} />,
    [fieldType, visibleFields.length],
  )
  const sidebarHeader = useMemo(
    () => (
      <FieldTypeFilter
        value={fieldType}
        onChange={setFieldType}
        totalCount={visibleFields.length}
        onCollapse={handleCollapseSidebar}
      />
    ),
    [fieldType, handleCollapseSidebar, visibleFields.length],
  )
  const choose = useCallback(
    (field: SourceField) => {
      const role = sourceFieldRole(field)
      edit((current) => setFieldSelected(current, field, role, true))
    },
    [edit],
  )
  const fieldsLabel = t('sql_vq_fields')
  const isView = mode === 'view'

  return (
    <WorkbenchLayout
      viewMode={isView}
      toolbar={
        <>
          <ConnectedChartPicker />
          {isView ? (
            <div
              key='view-controls'
              className={cn(styles.toolbarControls, 'flex min-w-0 flex-wrap items-center gap-1.5')}
            >
              <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
              <ConnectedViewQuickFields fields={fields} fieldsById={fieldsById} />
              <ConnectedViewFilterSummary fieldsById={fieldsById} />
            </div>
          ) : (
            <div
              key='edit-controls'
              className={cn(styles.toolbarControls, 'flex min-w-0 flex-wrap items-center gap-1.5')}
            >
              <div className='flex items-center gap-0.5'>
                <span className={styles.narrow}>
                  <FieldPicker
                    fields={visibleFields}
                    header={fieldHeader}
                    tooltip={fieldsLabel}
                    onChoose={choose}
                    trigger={
                      <Button variant='ghost' size='icon-sm' className='size-7' aria-label={fieldsLabel}>
                        <Columns3 className='size-3.5' />
                      </Button>
                    }
                  />
                </span>
                <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
                <ConnectedUndoRedo />
              </div>
              <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
              <ConnectedRowLimit />
            </div>
          )}
        </>
      }
      toolbarActions={toolbarActions}
      sidebarCollapsed={sidebarCollapsed}
      onSidebarCollapsedChange={setSidebarCollapsed}
      sidebar={<ConnectedFieldSidebar visibleFields={visibleFields} fieldHeader={sidebarHeader} onChoose={choose} />}
      shelves={<ConnectedShelves fields={fields} />}
      hint={<ConnectedChannelHint fields={fields} />}
    >
      {children}
    </WorkbenchLayout>
  )
})
