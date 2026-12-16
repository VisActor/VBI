import { Columns3, Plus, Redo2, Undo2, X } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { Button } from '../components/ui/button'
import { Separator } from '../components/ui/separator'
import { ChartPicker } from '../visual-query/ChartPicker'
import { IconAction } from '../visual-query/Controls'
import { DetailModeControl } from '../visual-query/DetailModeControl'
import { fieldTone } from '../visual-query/FieldIcon'
import { FieldList, FieldPicker } from '../visual-query/FieldList'
import { type FieldType, FieldTypeFilter } from '../visual-query/FieldTypeFilter'
import {
  BindingShelf,
  FilterOverlays,
  FilterShelf,
  updateChipRoom,
  useFilterOverlays,
} from '../visual-query/QueryShelves'
import { WorkbenchLayout } from '../visual-query/VisualQueryEditor'
import styles from '../visual-query/editor.module.css'
import {
  type FilterRole,
  type Measure,
  missingChartChannel,
  putBinding,
  type Role,
  setFieldSelected,
  withoutBinding,
} from '../visual-query/model'
import chipStyles from '../visual-query/shelfChip.module.css'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import { allowsDetailRows, type SourceField } from '../query/model'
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

const ConnectedDetailMode = memo(function ConnectedDetailMode() {
  const store = useChartEditorStoreApi()
  const edit = useChartEditorStore((s) => s.edit)
  useChartEditorStore(
    useShallow((s) => ({
      queryMode: s.config.queryMode,
      allowsDetail: allowsDetailRows(s.config),
    })),
  )
  return <DetailModeControl config={store.getState().config} onChange={edit} />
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
    <aside className={cn(styles.fields, 'min-h-0 flex-col border-r border-border/70 bg-muted/15')}>
      {fieldHeader}
      <FieldList fields={visibleFields} onChoose={onChoose} activeFieldIds={activeFieldIds} draggable />
    </aside>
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
    <div className='mx-3 mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md bg-muted px-2.5 py-1.5 text-xs'>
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
        <div
          key={node.id}
          className={`${chipStyles.chip} ${chipStyles.calculation} inline-flex max-w-full items-center gap-1 rounded-full pl-2 pr-0.5 text-xs ${fieldTone.measures.chip}`}
        >
          <span aria-hidden='true' className={`font-serif italic ${fieldTone.measures.ink}`}>
            ƒx
          </span>
          <span className='truncate' title={node.alias}>
            {node.alias}
          </span>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className={`${chipStyles.removeAction} size-5 rounded-full text-muted-foreground`}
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
    <div
      className='min-w-0'
      onPointerOverCapture={updateChipRoom}
      onPointerOutCapture={updateChipRoom}
      onFocusCapture={updateChipRoom}
      onBlurCapture={updateChipRoom}
    >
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

export const ConnectedWorkbench = memo(function ConnectedWorkbench({
  fields,
  toolbarActions,
  children,
}: {
  fields: SourceField[]
  toolbarActions?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  const edit = useChartEditorStore((s) => s.edit)
  const [fieldType, setFieldType] = useState<FieldType>('all')
  const visibleFields = useMemo(
    () => (fieldType === 'all' ? fields : fields.filter((field) => field.type === fieldType)),
    [fieldType, fields],
  )
  const fieldHeader = useMemo(
    () => <FieldTypeFilter value={fieldType} onChange={setFieldType} totalCount={visibleFields.length} />,
    [fieldType, visibleFields.length],
  )
  const choose = useCallback(
    (field: SourceField) => {
      const role = sourceFieldRole(field)
      edit((current) => setFieldSelected(current, field, role, true))
    },
    [edit],
  )
  const fieldsLabel = t('sql_vq_fields')

  return (
    <WorkbenchLayout
      toolbar={
        <>
          <ConnectedChartPicker />
          <div className='flex items-center gap-0.5'>
            <span className={styles.narrow}>
              <FieldPicker
                fields={visibleFields}
                header={fieldHeader}
                onChoose={choose}
                trigger={
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    className='size-7'
                    aria-label={fieldsLabel}
                    title={fieldsLabel}
                  >
                    <Columns3 className='size-3.5' />
                  </Button>
                }
              />
            </span>
            <Separator orientation='vertical' className='mx-1 data-[orientation=vertical]:h-4' />
            <ConnectedUndoRedo />
          </div>
          <ConnectedDetailMode />
          <ConnectedRowLimit />
        </>
      }
      toolbarActions={toolbarActions}
      sidebar={<ConnectedFieldSidebar visibleFields={visibleFields} fieldHeader={fieldHeader} onChoose={choose} />}
      shelves={<ConnectedShelves fields={fields} />}
      hint={<ConnectedChannelHint fields={fields} />}
    >
      {children}
    </WorkbenchLayout>
  )
})
