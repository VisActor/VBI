import { CalendarClock, CalendarDays, TextInitial } from 'lucide-react'
import type { SVGProps } from 'react'
import { sourceFieldRole, type SourceField } from '../query/sourceFields'
import type { Role } from './model'

function IntegerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 20'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.6}
      strokeLinecap='round'
      strokeLinejoin='round'
      {...props}
    >
      <path d='M2 5.5 4.5 4v12M8 6.5C8 5 9.2 4 10.6 4s2.6 1 2.6 2.6c0 1.5-.6 2.6-1.8 4.2L8 16h5.5M17 5.5c.5-.9 1.3-1.5 2.5-1.5 1.6 0 2.6 1.1 2.6 2.8S21.1 10 19.4 10h-.7m.7 0c1.8 0 2.9 1.2 2.9 3.1 0 1.8-1.2 3-2.9 3-1.2 0-2.2-.6-2.7-1.7' />
    </svg>
  )
}

function DecimalIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 20'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.6}
      strokeLinecap='round'
      strokeLinejoin='round'
      {...props}
    >
      <path d='M1.5 5.5 3.8 4v12M7 6.5C7 5 8 4 9.3 4s2.4 1 2.4 2.6c0 1.5-.6 2.6-1.6 4.2L7 16h5M17.8 5.5c.4-.9 1.2-1.5 2.3-1.5 1.5 0 2.5 1.1 2.5 2.8S21.7 10 20 10h-.7m.7 0c1.7 0 2.7 1.2 2.7 3.1 0 1.8-1.1 3-2.7 3-1.1 0-2-.6-2.5-1.7' />
      <circle cx='14.7' cy='15.7' r='1' fill='currentColor' stroke='none' />
    </svg>
  )
}

export const fieldTone = {
  dimensions: {
    ink: 'text-blue-700 dark:text-blue-400',
    chip: 'bg-blue-500/10 hover:bg-blue-500/15 dark:bg-blue-400/15 dark:hover:bg-blue-400/20',
  },
  measures: {
    ink: 'text-green-700 dark:text-green-400',
    chip: 'bg-green-500/10 hover:bg-green-500/15 dark:bg-green-400/15 dark:hover:bg-green-400/20',
  },
} satisfies Record<Role, { ink: string; chip: string }>

const icons = {
  string: TextInitial,
  integer: IntegerIcon,
  decimal: DecimalIcon,
  date: CalendarDays,
  datetime: CalendarClock,
}

export function FieldIcon({ field, role = sourceFieldRole(field) }: { field: SourceField; role?: Role }) {
  const kind = field.type === 'number' ? (field.numericKind ?? 'integer') : field.type
  const Icon = icons[kind]
  return (
    <Icon
      aria-hidden
      data-field-role={role}
      strokeWidth={1.6}
      className={`size-[13px] w-4 shrink-0 ${fieldTone[role].ink}`}
    />
  )
}
