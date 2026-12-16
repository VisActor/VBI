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
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground',
      )}
    >
      <div className='flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border/60 bg-muted/20 px-3 py-1.5'>
        {toolbar}
        {toolbarActions && <div className='ml-auto flex shrink-0 items-center gap-0.5'>{toolbarActions}</div>}
      </div>
      <FieldDragContext>
        <div className={cn(styles.workspace, 'min-h-0 flex-1')}>
          {sidebar}
          <div className='flex min-h-0 min-w-0 flex-1 flex-col overflow-auto'>
            <div className='shrink-0 border-b px-3 py-1.5'>{shelves}</div>
            {hint}
            <div
              className={cn(
                styles.preview,
                'relative flex w-full min-w-0 flex-1 flex-col overflow-hidden px-3 pt-3 pb-2',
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
            <IconAction label={t('sql_vq_undo')} disabled={!canUndo} onClick={undo}>
              <Undo2 className='size-3.5' />
            </IconAction>
            <IconAction label={t('sql_vq_redo')} disabled={!canRedo} onClick={redo}>
              <Redo2 className='size-3.5' />
            </IconAction>
          </div>
          <DetailModeControl config={config} onChange={onChange} />
          <ChartRowLimit value={config.limit} onChange={handleLimitChange} />
        </>
      }
      toolbarActions={toolbarActions}
      sidebar={
        <aside className={cn(styles.fields, 'min-h-0 flex-col border-r border-border/70 bg-muted/15')}>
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
