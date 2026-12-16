import { Plus } from 'lucide-react'
import { memo } from 'react'

import type { EditChart } from '../chart-editor/chartEditing'
import { Button } from '../components/ui/button'
import { useTranslation } from '../i18n'
import type { QueryConfig, SourceField } from '../query/model'
import { FieldPicker } from './FieldList'
import { missingChartChannel, putBinding } from './model'

export const ChannelHint = memo(function ChannelHint({
  config,
  fields,
  onChange,
}: {
  config: QueryConfig
  fields: SourceField[]
  onChange: (edit: EditChart) => void
}) {
  const { t } = useTranslation()
  const missing = missingChartChannel(config)
  if (!missing) {
    return null
  }
  const { role, channel } = missing
  const candidates = role === 'measures' ? fields.filter((f) => f.type === 'number') : fields
  return (
    <div className='mx-3 mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md bg-shell/85 px-2.5 py-1.5 text-xs'>
      <span>
        {t('sql_vq_channel_needed', {
          chart: t(`sql_vq_chart_${config.chartType}`),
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
        onChoose={(field) => onChange((current) => putBinding(current, field, role, { encoding: channel }))}
      />
    </div>
  )
})
