import { Fragment, memo, useId, type ReactNode } from 'react'

import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '../components/ui/select'
import { SimpleTooltip } from '../components/ui/simple-tooltip'
import { useTranslation } from '../i18n'
import motion from './menuMotion.module.css'

export function SelectControl<T extends string>({
  label,
  value,
  options,
  groups,
  onChange,
  describe,
}: {
  label: string
  value: T
  options: readonly T[]
  groups?: readonly (readonly T[])[]
  onChange: (value: T) => void
  describe: (value: T) => string
}) {
  const id = useId()
  const renderedGroups = groups ?? [options]
  return (
    <div className='grid min-w-0 gap-1.5'>
      <Label htmlFor={id} className='text-xs font-normal text-muted-foreground'>
        {label}
      </Label>
      <Select
        value={value}
        onValueChange={(key) => {
          const selected = options.find((option) => option === key)
          if (selected !== undefined) {
            onChange(selected)
          }
        }}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          size='xs'
          className='w-full min-w-0 bg-background px-2 text-[13px] shadow-none [&>svg]:size-3.5 [&>svg]:stroke-[1.5]'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          align='start'
          collisionPadding={8}
          className={`${motion.surface} max-h-(--radix-select-content-available-height)`}
        >
          {renderedGroups.map((group, groupIndex) => (
            <Fragment key={group.join('|') || groupIndex}>
              {groupIndex > 0 && <SelectSeparator />}
              {group.map((option) => (
                <SelectItem key={option} value={option} className='py-1 text-[13px]'>
                  {describe(option)}
                </SelectItem>
              ))}
            </Fragment>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function TextControl({ label, ...props }: React.ComponentProps<'input'> & { label: string }) {
  return (
    <Label className='font-normal leading-normal grid min-w-0 gap-1 text-xs text-muted-foreground'>
      {label}
      <Input className='h-8 text-[13px] text-foreground md:text-[13px]' {...props} />
    </Label>
  )
}

export function EditorForm({
  onSave,
  onCancel,
  disabled,
  children,
  ...props
}: Omit<React.ComponentProps<'form'>, 'onSubmit'> & {
  onSave: () => void
  onCancel: () => void
  disabled?: boolean
}) {
  const { t } = useTranslation()
  return (
    <form
      {...props}
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled) {
          onSave()
        }
      }}
    >
      {children}
      <div className='col-span-full flex justify-end gap-1.5 border-t pt-2'>
        <Button type='button' variant='ghost' size='xs' onClick={onCancel}>
          {t('sql_vq_cancel')}
        </Button>
        <Button type='submit' size='xs' disabled={disabled}>
          {t('sql_vq_apply')}
        </Button>
      </div>
    </form>
  )
}

export const IconAction = memo(function IconAction({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <SimpleTooltip content={label} disabled={disabled}>
      <Button
        type='button'
        variant='ghost'
        size='icon-sm'
        className='size-7 text-muted-foreground'
        aria-label={label}
        onClick={onClick}
        disabled={disabled}
      >
        {children}
      </Button>
    </SimpleTooltip>
  )
})
