import { useRef, useState } from 'react'

import { PopoverContent } from '../components/ui/popover'
import { useTranslation } from '../i18n'
import type { SourceField } from '../query/model'
import { EditorForm, TextControl } from './Controls'
import { FormatFields } from './FormatFields'
import motion from './menuMotion.module.css'
import type { Binding, BindingPatch, Measure } from './model'

export type BindingDetailKind = 'format' | 'rename' | 'quantile'

export function BindingDetail({
  kind,
  item,
  field,
  onSave,
  onClose,
  onClosed,
}: {
  kind: BindingDetailKind
  item: Binding
  field: SourceField
  onSave: (patch: BindingPatch) => void
  onClose: () => void
  onClosed: (restoreFocus: boolean) => void
}) {
  const { t } = useTranslation()
  const outside = useRef(false)
  const measure = item as Measure
  const [alias, setAlias] = useState(item.alias)
  const [format, setFormat] = useState(measure.format)
  const [quantile, setQuantile] = useState(
    String(measure.aggregate?.func === 'quantile' ? (measure.aggregate.quantile ?? 0.5) : 0.5),
  )
  const label = kind === 'rename' ? t('rename') : t(`sql_vq_${kind}`)
  const valid = kind !== 'rename' || !!alias.trim()
  return (
    <PopoverContent
      align='start'
      collisionPadding={8}
      aria-label={label}
      className={`${motion.surface} w-[min(18rem,calc(100vw-1rem))] max-h-(--radix-popover-content-available-height) overflow-y-auto p-3`}
      onInteractOutside={() => {
        outside.current = true
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        onClosed(!outside.current)
      }}
    >
      <div className='mb-2 text-[13px] font-medium'>
        {label} · {field.name}
      </div>
      <EditorForm
        className='grid min-w-0 gap-3'
        disabled={!valid}
        onCancel={onClose}
        onSave={() => {
          if (kind === 'rename') {
            onSave({ alias: alias.trim() })
          } else if (kind === 'format') {
            onSave({ format })
          } else {
            onSave({
              aggregate: { func: 'quantile', quantile: Number(quantile) },
            })
          }
          onClose()
        }}
      >
        {kind === 'rename' && (
          <TextControl
            required
            label={t('sql_vq_alias')}
            value={alias}
            onChange={(event) => setAlias(event.target.value)}
          />
        )}
        {kind === 'quantile' && (
          <TextControl
            required
            type='number'
            min={0}
            max={1}
            step='any'
            label={t('sql_vq_quantile')}
            value={quantile}
            onChange={(event) => setQuantile(event.target.value)}
          />
        )}
        {kind === 'format' && <FormatFields format={format} onChange={setFormat} />}
      </EditorForm>
    </PopoverContent>
  )
}
