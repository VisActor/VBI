import { ChevronRight, Code2 } from 'lucide-react'
import { Fragment, memo, useState } from 'react'

import { filterLabel } from '../visual-query/filter-labels'
import type { FilterNode } from '../visual-query/filter-model'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { logicTone } from './logicTone'
import { countLeafConditions, type FilterTreeClause, type FilterTreeGroup, isFilterTreeGroup } from './tree-model'

export interface FilterExpressionPreviewProps {
  value: FilterTreeGroup
  fieldsById: Map<string, SourceField>
  /** Render inside a collapsible shadcn card (default) or compact inverted tooltip. */
  variant?: 'panel' | 'tooltip'
  /** Whether the collapsible panel starts expanded (defaults to false). */
  defaultOpen?: boolean
  className?: string
}

function OpKeyword({ op, inverted }: { op: FilterTreeGroup['op']; inverted: boolean }) {
  const tone = logicTone[op]
  return (
    <span className={cn('font-semibold tracking-wide', inverted ? tone.keywordInverted : tone.keyword)}>
      {op.toUpperCase()}
    </span>
  )
}

function ExpressionNode({
  node,
  fieldsById,
  depth,
  inverted,
}: {
  node: FilterTreeClause
  fieldsById: Map<string, SourceField>
  depth: number
  inverted: boolean
}) {
  const { t } = useTranslation()
  const mutedText = inverted ? 'text-background/55' : 'text-muted-foreground'
  const guideBorder = inverted ? 'border-background/25' : 'border-border/60'

  if (!isFilterTreeGroup(node)) {
    const field = fieldsById.get(node.field)
    const label = field ? filterLabel(node as FilterNode, field, t, { expandValues: true }) : node.field
    return <span className={cn('break-words', inverted ? 'text-background' : 'text-foreground')}>{label}</span>
  }

  if (node.conditions.length === 0) {
    return <span className={cn('italic', mutedText)}>{t('sql_vq_empty_group')}</span>
  }

  const lines = (
    <div className='space-y-0.5'>
      {node.conditions.map((child, index) => {
        const prefix =
          index > 0 ? (
            <>
              <OpKeyword op={node.op} inverted={inverted} />{' '}
            </>
          ) : null

        if (isFilterTreeGroup(child)) {
          if (child.conditions.length === 0) {
            return (
              <div key={child.id} className='leading-5'>
                {prefix}
                <span className={mutedText}>(</span>
                <span className={cn('italic', mutedText)}>{t('sql_vq_empty_group')}</span>
                <span className={mutedText}>)</span>
              </div>
            )
          }
          return (
            <div key={child.id} className='leading-5'>
              <div>
                {prefix}
                <span className={mutedText}>(</span>
              </div>
              <div className={cn('ml-1.5 border-l pl-3', guideBorder)}>
                <ExpressionNode node={child} fieldsById={fieldsById} depth={depth + 1} inverted={inverted} />
              </div>
              <div className={mutedText}>)</div>
            </div>
          )
        }

        return (
          <div key={child.id} className='leading-5'>
            {prefix}
            <ExpressionNode node={child} fieldsById={fieldsById} depth={depth + 1} inverted={inverted} />
          </div>
        )
      })}
    </div>
  )

  return <Fragment>{lines}</Fragment>
}

export const FilterExpressionPreview = memo(function FilterExpressionPreview({
  value,
  fieldsById,
  variant = 'panel',
  defaultOpen = false,
  className,
}: FilterExpressionPreviewProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(defaultOpen)

  if (variant === 'tooltip') {
    return (
      <div
        data-slot='filter-tree-expression'
        className={cn(
          'vbi-ce-scroll max-h-56 min-w-0 overflow-x-hidden overflow-y-auto break-words text-left font-mono text-[11.5px]',
          className,
        )}
      >
        <ExpressionNode node={value} fieldsById={fieldsById} depth={0} inverted />
      </div>
    )
  }

  const leafCount = countLeafConditions(value)

  return (
    <div
      data-slot='filter-tree-expression'
      data-state={open ? 'open' : 'closed'}
      className={cn('min-w-0 overflow-hidden rounded-lg border border-border/80 bg-muted/25', className)}
    >
      <button
        type='button'
        data-slot='filter-tree-expression-toggle'
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className='flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/80 hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset'
      >
        <span className='flex min-w-0 items-center gap-1.5'>
          <ChevronRight
            aria-hidden='true'
            className={cn(
              'size-3.5 shrink-0 text-muted-foreground/80 transition-transform duration-150',
              open && 'rotate-90',
            )}
          />
          <Code2 aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground/80' strokeWidth={1.6} />
          <span className='truncate'>{t('sql_vq_logic_preview')}</span>
        </span>
        {leafCount > 0 && (
          <span className='inline-flex shrink-0 items-center rounded-md bg-background px-1.5 py-0.5 text-[11px] font-normal tabular-nums text-muted-foreground ring-1 ring-border/70'>
            {t('sql_vq_condition_count', { count: leafCount })}
          </span>
        )}
      </button>
      <div
        data-slot='filter-tree-expression-content'
        data-state={open ? 'open' : 'closed'}
        aria-hidden={!open || undefined}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-150 ease-out',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className='min-h-0 overflow-hidden'>
          <div className='vbi-ce-scroll max-h-44 min-w-0 overflow-x-hidden overflow-y-auto break-words border-t border-border/60 bg-background/65 px-3 py-2.5 font-mono text-[11.5px] dark:bg-background/30'>
            <ExpressionNode node={value} fieldsById={fieldsById} depth={0} inverted={false} />
          </div>
        </div>
      </div>
    </div>
  )
})
