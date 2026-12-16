import { useEffect, useMemo, useState } from 'react'

import { Button } from '../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog'
import type { FilterRole } from '../visual-query/model'
import { useTranslation } from '../i18n'
import type { SourceField } from '../query/model'
import type { SearchFilterValues } from '../query/protocol'
import { FilterTreeEditor } from './FilterTreeEditor'
import { type FilterTreeGroup, pruneFilterTree } from './tree-model'

export interface FilterTreeDialogProps<TGroup extends FilterTreeGroup = FilterTreeGroup> {
  open: boolean
  onOpenChange: (open: boolean) => void
  value: TGroup
  onApply: (next: TGroup) => void
  fields: SourceField[]
  role?: FilterRole
  title?: string
  description?: string
  searchFilterValues?: SearchFilterValues
  maxDepth?: number
}

export function FilterTreeDialog<TGroup extends FilterTreeGroup = FilterTreeGroup>({
  open,
  onOpenChange,
  value,
  onApply,
  fields,
  role = 'whereFilter',
  title,
  description,
  searchFilterValues,
  maxDepth = 4,
}: FilterTreeDialogProps<TGroup>) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<TGroup>(value)
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  useEffect(() => {
    if (open) {
      setDraft(value)
    }
  }, [open, value])

  const shelfLabel = t(`sql_vq_${role}`)
  const dialogTitle = title ?? t('sql_vq_edit_filter_tree', { shelf: shelfLabel })
  const dialogDescription = description ?? t('sql_vq_edit_filter_tree_help')

  function handleApply() {
    onApply(pruneFilterTree(draft, role, fieldsById))
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-slot='filter-tree-dialog'
        className='flex max-h-[86vh] flex-col gap-0 overflow-visible p-0 sm:max-w-[44rem]'
      >
        <DialogHeader className='shrink-0 gap-1 rounded-t-lg px-5 pt-4 pb-3 text-left'>
          <DialogTitle className='m-0! border-0! p-0! text-[15px]! leading-snug! font-semibold! tracking-tight! before:hidden! after:hidden!'>
            {dialogTitle}
          </DialogTitle>
          <DialogDescription className='m-0! p-0! text-xs! leading-normal! text-muted-foreground'>
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>

        <div className='vbi-ce-scroll min-h-0 flex-1 overflow-auto px-5 pt-1 pb-4'>
          <FilterTreeEditor
            value={draft}
            onChange={setDraft}
            fields={fields}
            role={role}
            searchFilterValues={searchFilterValues}
            draggable
            showExpression
            maxDepth={maxDepth}
          />
        </div>

        <DialogFooter className='shrink-0 flex-row items-center justify-between rounded-b-lg border-t border-border/70 px-5 py-3 sm:justify-between'>
          <Button
            type='button'
            variant='ghost'
            size='xs'
            disabled={draft.conditions.length === 0}
            onClick={() => setDraft({ ...draft, conditions: [] } as TGroup)}
            className='text-muted-foreground hover:text-foreground'
          >
            {t('sql_vq_clear_filters')}
          </Button>
          <div className='flex items-center gap-2'>
            <Button type='button' variant='ghost' size='sm' onClick={() => onOpenChange(false)}>
              {t('sql_vq_cancel')}
            </Button>
            <Button type='button' size='sm' onClick={handleApply}>
              {t('sql_vq_apply')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
