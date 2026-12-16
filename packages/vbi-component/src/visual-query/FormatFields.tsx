import { Checkbox } from '../components/ui/checkbox'
import { Label } from '../components/ui/label'
import { useTranslation } from '../i18n'
import { SelectControl, TextControl } from './Controls'
import type { Measure } from './model'

const textFields = ['prefix', 'suffix', 'symbol'] as const

type Format = NonNullable<Measure['format']>

export function FormatFields({ format, onChange }: { format?: Format; onChange: (format?: Format) => void }) {
  const { t } = useTranslation()
  const custom = format && !format.autoFormat ? format : undefined
  function changeNumber(key: 'fractionDigits' | 'ratio', input: HTMLInputElement) {
    onChange({
      ...custom,
      [key]: input.value === '' ? undefined : input.valueAsNumber,
    })
  }
  return (
    <>
      <SelectControl
        label={t('sql_vq_format')}
        value={custom?.type ?? (custom ? 'number' : 'auto')}
        options={['auto', 'number', 'percent', 'permille', 'scientific'] as const}
        describe={(key) => t(`sql_vq_format_${key}`)}
        onChange={(type) =>
          onChange(
            type === 'auto' ? { autoFormat: true } : { thousandSeparator: true, ...custom, type, autoFormat: false },
          )
        }
      />
      {custom && (
        <div className='col-span-full grid grid-cols-2 gap-2 rounded-md bg-muted/35 p-2'>
          <TextControl
            label={t('sql_vq_digits')}
            type='number'
            min={0}
            max={20}
            value={custom.fractionDigits ?? ''}
            placeholder='2'
            onChange={(event) => changeNumber('fractionDigits', event.currentTarget)}
          />
          <TextControl
            disabled={custom.type !== 'number' && custom.type !== undefined}
            label={t('sql_vq_divisor')}
            type='number'
            min='0.000000001'
            step='any'
            value={custom.ratio ?? ''}
            placeholder='1'
            onChange={(event) => changeNumber('ratio', event.currentTarget)}
          />
          {textFields.map((key) => (
            <TextControl
              key={key}
              label={t(`sql_vq_${key}`)}
              value={custom[key] ?? ''}
              onChange={(event) => onChange({ ...custom, [key]: event.target.value })}
            />
          ))}
          <Label className='font-normal leading-normal col-span-2 flex items-center gap-2 text-xs'>
            <Checkbox
              checked={custom.thousandSeparator ?? true}
              onCheckedChange={(v) => onChange({ ...custom, thousandSeparator: v === true })}
            />
            {t('sql_vq_thousands')}
          </Label>
        </div>
      )}
    </>
  )
}
