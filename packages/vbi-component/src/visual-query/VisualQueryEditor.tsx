import { Columns3, MoreHorizontal, PanelLeftOpen, Redo2, Undo2 } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { ChartRowLimit } from '../chart-editor/ChartRowLimit'
import type { ChartEditing } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/dropdown-menu'
import { Separator } from '../components/ui/separator'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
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
import motion from './menuMotion.module.css'
import { FieldDragContext } from './fieldDrag'
import { setFieldSelected } from './model'

export interface VisualQueryEditorProps extends ChartEditing {
  fields: SourceField[]
  searchFilterValues?: SearchFilterValues
  toolbarActions?: ReactNode
  children: ReactNode
}

const MIN_SIDEBAR_WIDTH = 168
const MAX_SIDEBAR_WIDTH = 420
const KEYBOARD_RESIZE_STEP = 16

export const WorkbenchLayout = memo(function WorkbenchLayout({
  toolbar,
  toolbarActions,
  sidebar,
  sidebarCollapsed = false,
  onSidebarCollapsedChange,
  viewMode = false,
  shelves,
  hint,
  children,
}: {
  toolbar: ReactNode
  toolbarActions?: ReactNode
  sidebar: ReactNode
  sidebarCollapsed?: boolean
  onSidebarCollapsedChange?: (collapsed: boolean) => void
  viewMode?: boolean
  shelves: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  const effectiveSidebarCollapsed = viewMode || sidebarCollapsed
  const workspaceRef = useRef<HTMLDivElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const dragCleanupRef = useRef<(() => void) | null>(null)
  const [sidebarWidth, setSidebarWidth] = useState<number>()
  const [resizing, setResizing] = useState(false)

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const clampSidebarWidth = useCallback((nextWidth: number) => {
    const workspaceWidth = workspaceRef.current?.getBoundingClientRect().width ?? 0
    const dynamicMax =
      workspaceWidth > 0
        ? Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, Math.floor(workspaceWidth * 0.45)))
        : MAX_SIDEBAR_WIDTH
    return Math.min(dynamicMax, Math.max(MIN_SIDEBAR_WIDTH, Math.round(nextWidth)))
  }, [])

  const handleResizePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || effectiveSidebarCollapsed) {
        return
      }
      event.preventDefault()
      dragCleanupRef.current?.()
      const startX = event.clientX
      const startWidth = sidebarRef.current?.getBoundingClientRect().width || sidebarWidth || 220
      setResizing(true)
      const prevCursor = document.body.style.cursor
      const prevUserSelect = document.body.style.userSelect
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'

      const handleMove = (moveEvent: PointerEvent) => {
        setSidebarWidth(clampSidebarWidth(startWidth + (moveEvent.clientX - startX)))
      }
      const cleanup = () => {
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerup', cleanup)
        window.removeEventListener('pointercancel', cleanup)
        document.body.style.cursor = prevCursor
        document.body.style.userSelect = prevUserSelect
        dragCleanupRef.current = null
        setResizing(false)
      }
      dragCleanupRef.current = cleanup
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerup', cleanup)
      window.addEventListener('pointercancel', cleanup)
    },
    [clampSidebarWidth, effectiveSidebarCollapsed, sidebarWidth],
  )

  const handleResizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const currentWidth = sidebarRef.current?.getBoundingClientRect().width || sidebarWidth || 220
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setSidebarWidth(clampSidebarWidth(currentWidth - KEYBOARD_RESIZE_STEP))
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setSidebarWidth(clampSidebarWidth(currentWidth + KEYBOARD_RESIZE_STEP))
      } else if (event.key === 'Home') {
        event.preventDefault()
        setSidebarWidth(MIN_SIDEBAR_WIDTH)
      } else if (event.key === 'End') {
        event.preventDefault()
        setSidebarWidth(clampSidebarWidth(MAX_SIDEBAR_WIDTH))
      }
    },
    [clampSidebarWidth, sidebarWidth],
  )

  const handleResizeDoubleClick = useCallback(() => setSidebarWidth(undefined), [])
  const handleExpandSidebar = useCallback(() => onSidebarCollapsedChange?.(false), [onSidebarCollapsedChange])

  return (
    <div
      className={cn(
        styles.editor,
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-shell text-foreground',
      )}
    >
      <FieldDragContext>
        <div ref={workspaceRef} className={cn(styles.workspace, 'min-h-0 flex-1 p-2')}>
          <aside
            ref={sidebarRef}
            data-sidebar-collapsed={effectiveSidebarCollapsed ? 'true' : 'false'}
            data-sidebar-resizing={resizing ? 'true' : undefined}
            aria-hidden={effectiveSidebarCollapsed || undefined}
            inert={effectiveSidebarCollapsed || undefined}
            style={
              !effectiveSidebarCollapsed && sidebarWidth !== undefined ? { width: `${sidebarWidth}px` } : undefined
            }
            className={cn(styles.fields, 'min-h-0 flex-col bg-transparent')}
          >
            {sidebar}
          </aside>
          {!effectiveSidebarCollapsed && (
            <div
              role='separator'
              aria-orientation='vertical'
              aria-label={t('sql_vq_resize_fields')}
              aria-valuemin={MIN_SIDEBAR_WIDTH}
              aria-valuemax={MAX_SIDEBAR_WIDTH}
              aria-valuenow={sidebarWidth}
              tabIndex={0}
              data-sidebar-resizer
              data-resizing={resizing ? 'true' : undefined}
              onPointerDown={handleResizePointerDown}
              onKeyDown={handleResizeKeyDown}
              onDoubleClick={handleResizeDoubleClick}
              className={cn(
                styles.resizeHandle,
                'group/resize relative w-2 shrink-0 cursor-col-resize select-none touch-none items-center justify-center focus-visible:outline-hidden',
              )}
            >
              <span
                aria-hidden='true'
                className={cn(
                  'w-[3px] rounded-full transition-[background-color,height] duration-150',
                  resizing
                    ? 'h-full bg-primary/55'
                    : 'h-12 bg-transparent group-hover/resize:bg-foreground/20 group-focus-visible/resize:bg-primary/50',
                )}
              />
            </div>
          )}
          <div className={cn(styles.stage, 'vbi-ce-scroll flex min-h-0 min-w-0 flex-1 flex-col gap-2')}>
            <div
              data-workbench-card='query'
              className={cn(
                styles.queryCard,
                'flex shrink-0 flex-col overflow-hidden rounded-lg border border-black/[0.06] bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04),0_2px_6px_-2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:shadow-[0_1px_3px_rgba(0,0,0,0.32)]',
              )}
            >
              <div
                className={cn(
                  'flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 px-2.5 py-1.5 transition-colors duration-200',
                  !viewMode && 'border-b border-border/60',
                )}
              >
                {!viewMode && sidebarCollapsed && onSidebarCollapsedChange && (
                  <span className={cn(styles.wideOnly, 'items-center gap-1')}>
                    <IconAction label={t('sql_vq_expand_fields')} onClick={handleExpandSidebar}>
                      <PanelLeftOpen className='size-3.5' strokeWidth={1.6} />
                    </IconAction>
                    <Separator orientation='vertical' className='mx-0.5 data-[orientation=vertical]:h-4' />
                  </span>
                )}
                {toolbar}
                {toolbarActions && <div className='ml-auto flex shrink-0 items-center gap-0.5'>{toolbarActions}</div>}
              </div>
              <div
                data-slot='workbench-shelves-drawer'
                data-state={viewMode ? 'closed' : 'open'}
                aria-hidden={viewMode || undefined}
                inert={viewMode || undefined}
                className={cn(
                  styles.shelvesDrawer,
                  'grid min-h-0',
                  viewMode ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
                )}
              >
                <div className='min-h-0 overflow-hidden'>
                  <div className='vbi-ce-scroll max-h-full overflow-y-auto px-3 py-2'>{shelves}</div>
                  {hint}
                </div>
              </div>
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const handleCollapseSidebar = useCallback(() => setSidebarCollapsed(true), [])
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
          <ChartRowLimit value={config.limit} onChange={handleLimitChange} />
        </>
      }
      toolbarActions={
        <>
          {toolbarActions}
          <DropdownMenu open={moreMenuOpen} onOpenChange={setMoreMenuOpen}>
            <SimpleTooltip content={t('sql_vq_more_actions')} side='bottom' disabled={moreMenuOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  data-testid='vq-more-menu'
                  aria-label={t('sql_vq_more_actions')}
                  className='size-7 text-muted-foreground hover:text-foreground'
                >
                  <MoreHorizontal className='size-4 stroke-[1.6]' />
                </Button>
              </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent align='end' collisionPadding={8} className={`${motion.surface} min-w-48`}>
              <DetailModeControl variant='menu' config={config} onChange={onChange} />
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
      sidebarCollapsed={sidebarCollapsed}
      onSidebarCollapsedChange={setSidebarCollapsed}
      sidebar={
        <>
          {sidebarHeader}
          <FieldList fields={visibleFields} onChoose={choose} activeFieldIds={activeFieldIds} draggable />
        </>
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
