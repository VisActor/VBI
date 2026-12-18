import { ChevronDown, Filter, Redo2, Undo2, X } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { Button } from '../components/ui/button'
import { Separator } from '../components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip'
import {
  FilterExpressionPreview,
  FilterGroupChip,
  formatFilterGroupSummary,
  isFilterTreeGroup,
  type FilterTreeGroup,
} from '../filter-tree'
import { ChannelHintBanner } from '../visual-query/ChannelHint'
import { ChartPicker } from '../visual-query/ChartPicker'
import { IconAction } from '../visual-query/Controls'
import { FieldIcon, fieldTone } from '../visual-query/FieldIcon'
import { SidebarCollapseButton } from '../visual-query/FieldTypeFilter'
import {
  FieldList,
  FieldPicker,
  NarrowFieldPicker,
  parseActiveFieldIds,
  useFieldSidebarState,
} from '../visual-query/FieldList'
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
import type { SearchFilterValues } from '../query/protocol'
import { sourceFieldRole } from '../query/sourceFields'
import { ChartRowLimit } from './ChartRowLimit'
import { useChartEditorStore, useChartEditorStoreApi } from './chartEditorStore'

const ConnectedChartPicker = memo(function ConnectedChartPicker({
  variant = 'toolbar',
}: {
  variant?: 'toolbar' | 'sidebar'
}) {
  const chartType = useChartEditorStore((s) => s.config.chartType)
  const changeChartType = useChartEditorStore((s) => s.changeChartType)
  return <ChartPicker value={chartType} onChange={changeChartType} variant={variant} />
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
  onCollapse,
  onChoose,
}: {
  visibleFields: SourceField[]
  fieldHeader: ReactNode
  onCollapse: () => void
  onChoose: (field: SourceField) => void
}) {
  const activeFieldKey = useChartEditorStore(
    (s) =>
      `${s.config.dimensions.map((d) => d.field).join('\0')}\x01${s.config.measures.map((m) => m.field).join('\0')}`,
  )
  const activeFieldIds = useMemo(() => parseActiveFieldIds(activeFieldKey), [activeFieldKey])

  return (
    <>
      <div className='flex shrink-0 items-center justify-between gap-1.5 border-b border-border/60 px-1.5 py-1.5'>
        <ConnectedChartPicker variant='sidebar' />
        <SidebarCollapseButton onCollapse={onCollapse} />
      </div>
      {fieldHeader}
      <FieldList fields={visibleFields} onChoose={onChoose} activeFieldIds={activeFieldIds} draggable />
    </>
  )
})

const ConnectedChannelHint = memo(function ConnectedChannelHint({ fields }: { fields: SourceField[] }) {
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
  return (
    <ChannelHintBanner
      chartType={chartType}
      role={role}
      channel={channel}
      fields={fields}
      onPick={(field) => edit((current) => putBinding(current, field, role, { encoding: channel }))}
    />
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
      activeConditionId={overlays.activeCondition?.role === role ? overlays.activeCondition.id : undefined}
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

const QuickFieldPicker = memo(function QuickFieldPicker({
  role,
  fields,
  activeFieldIds,
  primaryField,
  label,
  hasSelection,
  testId,
  onChoose,
}: {
  role: Role
  fields: SourceField[]
  activeFieldIds: ReadonlySet<string>
  primaryField?: SourceField
  label: string
  hasSelection: boolean
  testId: string
  onChoose: (field: SourceField) => void
}) {
  const { t } = useTranslation()
  const roleLabel = t(`sql_vq_${role}`)
  return (
    <FieldPicker
      multiple
      fields={fields}
      activeFieldIds={activeFieldIds}
      tooltip={roleLabel}
      onChoose={onChoose}
      trigger={
        <Button
          type='button'
          variant='ghost'
          size='xs'
          data-testid={testId}
          aria-label={`${roleLabel} · ${label}`}
          className={cn(
            'h-7 max-w-full gap-1.5 rounded-md px-2 text-xs font-normal',
            hasSelection ? fieldTone[role].chip : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          )}
        >
          {primaryField && <FieldIcon field={primaryField} role={role} />}
          <span className='min-w-0 truncate'>{label}</span>
          <ChevronDown className='size-3 shrink-0 opacity-60' />
        </Button>
      }
    />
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

  const dimLabel =
    dimensions.length > 0
      ? dimensions.map((item) => item.alias || fieldsById.get(item.field)?.name || item.field).join(' · ')
      : t('sql_vq_dimensions')
  const measureLabel =
    measures.length > 0
      ? measures
          .map(
            (item) =>
              `${t(`sql_vq_agg_${item.aggregate.func}`)}(${item.alias || fieldsById.get(item.field)?.name || item.field})`,
          )
          .join(' · ')
      : t('sql_vq_measures')

  return (
    <div className='flex min-w-0 flex-wrap items-center gap-1'>
      <QuickFieldPicker
        role='dimensions'
        fields={dimensionFields}
        activeFieldIds={activeDimensionIds}
        primaryField={primaryDimField}
        label={dimLabel}
        hasSelection={dimensions.length > 0}
        testId='view-dimension-picker'
        onChoose={handleToggleDimension}
      />
      <QuickFieldPicker
        role='measures'
        fields={measureFields}
        activeFieldIds={activeMeasureIds}
        primaryField={primaryMeasureField}
        label={measureLabel}
        hasSelection={measures.length > 0}
        testId='view-measure-picker'
        onChoose={handleToggleMeasure}
      />
    </div>
  )
})

type ViewFilterChipItem =
  | {
      kind: 'condition'
      id: string
      role: FilterRole
      node: FilterNode
      field: SourceField
      text: string
    }
  | {
      kind: 'group'
      id: string
      role: FilterRole
      node: FilterTreeGroup
      text: string
    }

const ViewFilterConditionChip = memo(function ViewFilterConditionChip({
  chip,
  rootGroup,
  fieldsById,
  isEditing,
  onEdit,
}: {
  chip: Extract<ViewFilterChipItem, { kind: 'condition' }>
  rootGroup: FilterTreeGroup
  fieldsById: Map<string, SourceField>
  isEditing: boolean
  onEdit: (role: FilterRole, field: SourceField, item: FilterNode, anchor: HTMLButtonElement) => void
}) {
  const { t } = useTranslation()
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const highlightIds = useMemo(() => new Set([chip.id]), [chip.id])
  const roleLabel = t(`sql_vq_${chip.role}`)
  const handleTooltipOpenChange = useCallback((next: boolean) => setTooltipOpen(!isEditing && next), [isEditing])
  const handleEdit = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => onEdit(chip.role, chip.field, chip.node, event.currentTarget),
    [chip.field, chip.node, chip.role, onEdit],
  )

  return (
    <Tooltip open={!isEditing && tooltipOpen} onOpenChange={handleTooltipOpenChange}>
      <TooltipTrigger asChild>
        <Button
          type='button'
          size='xs'
          variant='ghost'
          data-testid='view-filter-chip'
          data-filter-id={chip.id}
          data-filter-role={chip.role}
          aria-label={chip.text}
          aria-haspopup='dialog'
          onClick={handleEdit}
          className={cn(
            'h-6 max-w-64 gap-1 rounded-full bg-muted/70 px-2.5 text-xs font-normal text-foreground transition-colors hover:bg-accent hover:text-foreground dark:bg-secondary/90 dark:hover:bg-accent',
            isEditing && 'bg-accent ring-1 ring-ring/50',
          )}
        >
          <Filter aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' strokeWidth={1.6} />
          <span className='min-w-0 truncate'>{chip.text}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side='bottom' className='max-w-[min(40rem,calc(100vw-2rem))] px-3.5 py-2.5 text-left text-pretty'>
        <FilterExpressionPreview
          variant='tooltip'
          label={roleLabel}
          value={rootGroup}
          fieldsById={fieldsById}
          highlightIds={highlightIds}
        />
      </TooltipContent>
    </Tooltip>
  )
})

const ViewFilterGroupItem = memo(function ViewFilterGroupItem({
  chip,
  fields,
  fieldsById,
  rootGroup,
  searchFilterValues,
  isOpen,
  onOpenGroup,
  onUpdateGroup,
}: {
  chip: Extract<ViewFilterChipItem, { kind: 'group' }>
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
  rootGroup: FilterTreeGroup
  searchFilterValues?: SearchFilterValues
  isOpen: boolean
  onOpenGroup: (id: string | undefined) => void
  onUpdateGroup: (role: FilterRole, id: string, nextGroup: FilterTreeGroup) => void
}) {
  const { t } = useTranslation()
  const highlightIds = useMemo(() => new Set([chip.id]), [chip.id])
  const roleLabel = t(`sql_vq_${chip.role}`)
  const tooltipContent = useMemo(
    () => (
      <FilterExpressionPreview
        variant='tooltip'
        label={roleLabel}
        value={rootGroup}
        fieldsById={fieldsById}
        highlightIds={highlightIds}
      />
    ),
    [fieldsById, highlightIds, roleLabel, rootGroup],
  )
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => onOpenGroup(nextOpen ? chip.id : undefined),
    [chip.id, onOpenGroup],
  )
  const handleChange = useCallback(
    (nextGroup: FilterTreeGroup) => onUpdateGroup(chip.role, chip.id, nextGroup),
    [chip.id, chip.role, onUpdateGroup],
  )

  return (
    <FilterGroupChip
      group={chip.node}
      fields={fields}
      role={chip.role}
      variant='preview'
      allowAddRemove={false}
      searchFilterValues={searchFilterValues}
      open={isOpen}
      onOpenChange={handleOpenChange}
      onChange={handleChange}
      tooltipContent={tooltipContent}
      tooltipSide='bottom'
    />
  )
})

function buildViewFilterChips(
  role: FilterRole,
  group: FilterTreeGroup,
  fieldsById: Map<string, SourceField>,
  t: ReturnType<typeof useTranslation>['t'],
): ViewFilterChipItem[] {
  const items: ViewFilterChipItem[] = []
  for (const node of group.conditions) {
    if (isFilterTreeGroup(node)) {
      items.push({ kind: 'group', id: node.id, role, node, text: formatFilterGroupSummary(node, fieldsById, t) })
    } else {
      const field = fieldsById.get(node.field)
      if (field) {
        items.push({
          kind: 'condition',
          id: node.id,
          role,
          node: node as FilterNode,
          field,
          text: filterLabel(node as FilterNode, field, t),
        })
      }
    }
  }
  return items
}

const ConnectedViewFilterRows = memo(function ConnectedViewFilterRows({
  fields,
  fieldsById,
}: {
  fields: SourceField[]
  fieldsById: Map<string, SourceField>
}) {
  const { t } = useTranslation()
  const store = useChartEditorStoreApi()
  const edit = useChartEditorStore((s) => s.edit)
  const searchFilterValues = useChartEditorStore((s) => s.searchFilterValues)
  const { whereFilter, havingFilter, queryMode } = useChartEditorStore(
    useShallow((s) => ({
      whereFilter: s.config.whereFilter,
      havingFilter: s.config.havingFilter,
      queryMode: s.config.queryMode,
    })),
  )
  const getConfig = useCallback(() => store.getState().config, [store])
  const overlays = useFilterOverlays({ fields, getConfig, onChange: edit, searchFilterValues })
  const whereChips = useMemo(
    () => buildViewFilterChips('whereFilter', whereFilter, fieldsById, t),
    [fieldsById, t, whereFilter],
  )
  const havingChips = useMemo(
    () => (queryMode === 'aggregate' ? buildViewFilterChips('havingFilter', havingFilter, fieldsById, t) : []),
    [fieldsById, havingFilter, queryMode, t],
  )
  const hasBothRoles = whereChips.length > 0 && havingChips.length > 0

  if (whereChips.length === 0 && havingChips.length === 0) {
    return null
  }

  const renderChip = (chip: ViewFilterChipItem) => {
    const rootGroup = chip.role === 'whereFilter' ? whereFilter : havingFilter
    return chip.kind === 'group' ? (
      <ViewFilterGroupItem
        key={`${chip.role}:${chip.id}`}
        chip={chip}
        fields={fields}
        fieldsById={fieldsById}
        rootGroup={rootGroup}
        searchFilterValues={searchFilterValues}
        isOpen={overlays.openGroupId === chip.id}
        onOpenGroup={overlays.handleOpenGroup}
        onUpdateGroup={overlays.handleUpdateGroup}
      />
    ) : (
      <ViewFilterConditionChip
        key={`${chip.role}:${chip.id}`}
        chip={chip}
        rootGroup={rootGroup}
        fieldsById={fieldsById}
        isEditing={overlays.activeCondition?.role === chip.role && overlays.activeCondition.id === chip.id}
        onEdit={overlays.handleEditCondition}
      />
    )
  }

  return (
    <>
      <div
        data-testid='view-filter-summary'
        className='vbi-ce-scroll flex min-h-0 min-w-0 flex-wrap items-center gap-1.5 overflow-y-auto px-2.5 pt-0.5 pb-2'
      >
        {whereChips.map(renderChip)}
        {hasBothRoles && (
          <Separator
            orientation='vertical'
            data-testid='view-filter-divider'
            className='mx-0.5 data-[orientation=vertical]:h-3.5'
          />
        )}
        {havingChips.map(renderChip)}
      </div>
      <FilterOverlays
        fields={fields}
        getConfig={getConfig}
        onChange={edit}
        searchFilterValues={searchFilterValues}
        state={overlays}
      />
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
  const edit = useChartEditorStore((s) => s.edit)
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])
  const { visibleFields, fieldHeader, sidebarCollapsed, setSidebarCollapsed, collapseSidebar } =
    useFieldSidebarState(fields)
  const choose = useCallback(
    (field: SourceField) => {
      const role = sourceFieldRole(field)
      edit((current) => setFieldSelected(current, field, role, true))
    },
    [edit],
  )
  const isView = mode === 'view'

  return (
    <WorkbenchLayout
      viewMode={isView}
      toolbar={
        isView ? (
          <>
            <ConnectedChartPicker />
            <div
              key='view-controls'
              className={cn(styles.toolbarControls, 'flex min-w-0 flex-wrap items-center gap-1.5')}
            >
              <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
              <ConnectedViewQuickFields fields={fields} fieldsById={fieldsById} />
            </div>
          </>
        ) : (
          <div
            key='edit-controls'
            className={cn(styles.toolbarControls, 'flex min-w-0 flex-wrap items-center gap-1.5')}
          >
            {sidebarCollapsed && (
              <>
                <ConnectedChartPicker />
                <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
              </>
            )}
            <div className='flex items-center gap-0.5'>
              <NarrowFieldPicker
                fields={visibleFields}
                header={
                  <>
                    <div className='flex items-center border-b border-border/60 px-1.5 py-1.5'>
                      <ConnectedChartPicker variant='sidebar' />
                    </div>
                    {fieldHeader}
                  </>
                }
                onChoose={choose}
              />
              <span className={cn(styles.narrow, 'items-center')}>
                <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
              </span>
              <ConnectedUndoRedo />
            </div>
            <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
            <ConnectedRowLimit />
          </div>
        )
      }
      toolbarActions={toolbarActions}
      toolbarSubbar={isView ? <ConnectedViewFilterRows fields={fields} fieldsById={fieldsById} /> : undefined}
      sidebarCollapsed={sidebarCollapsed}
      onSidebarCollapsedChange={setSidebarCollapsed}
      sidebar={
        <ConnectedFieldSidebar
          visibleFields={visibleFields}
          fieldHeader={fieldHeader}
          onCollapse={collapseSidebar}
          onChoose={choose}
        />
      }
      shelves={<ConnectedShelves fields={fields} />}
      hint={<ConnectedChannelHint fields={fields} />}
    >
      {children}
    </WorkbenchLayout>
  )
})
