import { Fragment, memo } from 'react'

import { filterLabel } from '../visual-query/filter-labels'
import type { FilterNode } from '../visual-query/filter-model'
import { useTranslation } from '../i18n'
import { cn } from '../lib/utils'
import type { SourceField } from '../query/model'
import { type FilterTreeClause, type FilterTreeGroup, isFilterTreeGroup } from './tree-model'

export interface FilterExpressionPreviewProps {
  value: FilterTreeGroup
  fieldsById: Map<string, SourceField>
  /** Render inside a bordered preview panel (default) or compact inverted tooltip. */
  variant?: 'panel' | 'tooltip'
  className?: string
}

function OpKeyword({ op, inverted }: { op: FilterTreeGroup['op']; inverted: boolean }) {
  return (
    <span
      className={cn(
        'font-semibold tracking-wide',
        op === 'or'
          ? inverted
            ? 'text-amber-300 dark:text-amber-600'
            : 'text-amber-700 dark:text-amber-300'
          : inverted
            ? 'text-background/85'
            : 'text-foreground/80',
      )}
    >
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
  const guideBorder = inverted ? 'border-background/25' : 'border-border/70'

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
              <div className={cn('ml-2 border-l pl-3', guideBorder)}>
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
  className,
}: FilterExpressionPreviewProps) {
  const { t } = useTranslation()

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

  return (
    <div
      data-slot='filter-tree-expression'
      className={cn('min-w-0 space-y-1.5 border-t border-border/70 pt-3', className)}
    >
      <div className='text-[11px] font-medium text-muted-foreground'>{t('sql_vq_logic_preview')}</div>
      <div className='vbi-ce-scroll max-h-44 min-w-0 overflow-x-hidden overflow-y-auto break-words rounded-md bg-muted/35 px-3 py-2 font-mono text-[11.5px]'>
        <ExpressionNode node={value} fieldsById={fieldsById} depth={0} inverted={false} />
      </div>
    </div>
  )
})
