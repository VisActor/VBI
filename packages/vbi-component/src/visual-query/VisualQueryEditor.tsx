import { Columns3, Redo2, Undo2 } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'

import { ChartRowLimit } from '../chart-editor/ChartRowLimit'
import type { ChartEditing } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { Separator } from '../components/ui/separator'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SearchFilterValues } from '../query/protocol'
import { sourceFieldRole, type SourceField } from '../query/sourceFields'
import { ChannelHint } from './ChannelHint'
import { ChartPicker } from './ChartPicker'
import { IconAction } from './Controls'
import { DetailModeControl } from './DetailModeControl'
import { FieldList, FieldPicker } from './FieldList'
import { type FieldType, FieldTypeFilter } from './FieldTypeFilter'
import { QueryShelves } from './QueryShelves'
import styles from './editor.module.css'
import { FieldDragContext } from './fieldDrag'
import { setFieldSelected } from './model'

export interface VisualQueryEditorProps extends ChartEditing {
  fields: SourceField[]
  searchFilterValues?: SearchFilterValues
  toolbarActions?: ReactNode
  children: ReactNode
}

export const WorkbenchLayout = memo(function WorkbenchLayout({
  toolbar,
  toolbarActions,
  sidebar,
  shelves,
  hint,
  children,
}: {
  toolbar: ReactNode
  toolbarActions?: ReactNode
  sidebar: ReactNode
  shelves: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        styles.editor,
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-shell text-foreground',
      )}
    >
      <FieldDragContext>
        <div className={cn(styles.workspace, 'min-h-0 flex-1 gap-2 p-2')}>
          {sidebar}
          <div className={cn(styles.stage, 'vbi-ce-scroll flex min-h-0 min-w-0 flex-1 flex-col gap-2')}>
            <div
              data-workbench-card='query'
              className={cn(
                styles.queryCard,
                'flex shrink-0 flex-col overflow-hidden rounded-lg border border-black/[0.06] bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04),0_2px_6px_-2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:shadow-[0_1px_3px_rgba(0,0,0,0.32)]',
              )}
            >
              <div className='flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-border/60 px-2.5 py-1.5'>
                {toolbar}
                {toolbarActions && <div className='ml-auto flex shrink-0 items-center gap-0.5'>{toolbarActions}</div>}
              </div>
              <div className='vbi-ce-scroll min-h-0 overflow-y-auto px-3 py-2'>{shelves}</div>
              {hint}
            </div>
            <div
              data-workbench-card='preview'
              className={cn(
                styles.preview,
                'relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-black/[0.06] bg-card text-card-foreground px-3 pt-3 pb-2 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_2px_6px_-2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:shadow-[0_1px_3px_rgba(0,0,0,0.32)]',
              )}
            >
              {children}
            </div>
          </div>
        </div>
      </FieldDragContext>
    </div>
  )
})

export const VisualQueryEditor = memo(function VisualQueryEditor({
  fields,
  config,
  onChange,
  changeChartType,
  children,
  toolbarActions,
  canUndo,
  canRedo,
  undo,
  redo,
  searchFilterValues,
}: VisualQueryEditorProps) {
  const { t } = useTranslation()
  const [fieldType, setFieldType] = useState<FieldType>('all')
  const visibleFields = useMemo(
    () => (fieldType === 'all' ? fields : fields.filter((field) => field.type === fieldType)),
    [fieldType, fields],
  )
  // Key activeFieldIds by field-id signature so aggregation/alias/sort/filter edits keep Set identity stable
  const activeFieldKey = `${config.dimensions.map((d) => d.field).join('\0')}\x01${config.measures.map((m) => m.field).join('\0')}`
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
  const fieldHeader = useMemo(
    () => <FieldTypeFilter value={fieldType} onChange={setFieldType} totalCount={visibleFields.length} />,
    [fieldType, visibleFields.length],
  )
  const choose = useCallback(
    (field: SourceField) => {
      const role = sourceFieldRole(field)
      onChange((current) => setFieldSelected(current, field, role, true))
    },
    [onChange],
  )
  const handleLimitChange = useCallback(
    (limit: number | undefined) => onChange((current) => ({ ...current, limit })),
    [onChange],
  )
  const fieldsLabel = t('sql_vq_fields')
  return (
    <WorkbenchLayout
      toolbar={
        <>
          <ChartPicker value={config.chartType} onChange={changeChartType} />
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
            <IconAction label={t('sql_vq_undo')} disabled={!canUndo} onClick={undo}>
              <Undo2 className='size-3.5' />
            </IconAction>
            <IconAction label={t('sql_vq_redo')} disabled={!canRedo} onClick={redo}>
              <Redo2 className='size-3.5' />
            </IconAction>
          </div>
          <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
          <DetailModeControl config={config} onChange={onChange} />
          <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
          <ChartRowLimit value={config.limit} onChange={handleLimitChange} />
        </>
      }
      toolbarActions={toolbarActions}
      sidebar={
        <aside className={cn(styles.fields, 'min-h-0 flex-col bg-transparent')}>
          {fieldHeader}
          <FieldList fields={visibleFields} onChoose={choose} activeFieldIds={activeFieldIds} draggable />
        </aside>
      }
      shelves={
        <QueryShelves fields={fields} config={config} onChange={onChange} searchFilterValues={searchFilterValues} />
      }
      hint={<ChannelHint config={config} fields={fields} onChange={onChange} />}
    >
      {children}
    </WorkbenchLayout>
  )
})
