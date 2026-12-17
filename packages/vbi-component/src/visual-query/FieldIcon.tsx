import { Calendar, CalendarClock, Type, type LucideIcon } from 'lucide-react'
import type { SVGProps } from 'react'
import { cn } from '../lib/utils'
import { sourceFieldRole, type SourceField } from '../query/sourceFields'
import type { Role } from './model'

function Number123Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.75}
      strokeLinecap='round'
      strokeLinejoin='round'
      {...props}
    >
      <path d='M2.5 8.75 4.75 6.5v11' />
      <path d='M8.25 6.5H12a1.25 1.25 0 0 1 1.25 1.25v3A1.25 1.25 0 0 1 12 12H9.5a1.25 1.25 0 0 0-1.25 1.25v3a1.25 1.25 0 0 0 1.25 1.25h3.75' />
      <path d='M16.5 6.5h3.25a1.75 1.75 0 0 1 1.75 1.75v2A1.75 1.75 0 0 1 19.75 12H18h1.75a1.75 1.75 0 0 1 1.75 1.75v2a1.75 1.75 0 0 1-1.75 1.75H16.5' />
    </svg>
  )
}

export const fieldTone = {
  dimensions: {
    ink: 'text-blue-600 dark:text-blue-400',
    chip: 'bg-blue-500/10 hover:bg-blue-500/20 aria-expanded:bg-blue-500/20 dark:bg-blue-400/15 dark:hover:bg-blue-400/28 dark:aria-expanded:bg-blue-400/28',
  },
  measures: {
    ink: 'text-emerald-600 dark:text-emerald-400',
    chip: 'bg-emerald-500/10 hover:bg-emerald-500/20 aria-expanded:bg-emerald-500/20 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/28 dark:aria-expanded:bg-emerald-400/28',
  },
} satisfies Record<Role, { ink: string; chip: string }>

type IconComponent = LucideIcon | typeof Number123Icon

const icons: Record<SourceField['type'], IconComponent> = {
  string: Type,
  number: Number123Icon,
  date: Calendar,
  datetime: CalendarClock,
}

export function FieldTypeIcon({
  type,
  role = type === 'number' ? 'measures' : 'dimensions',
  className,
}: {
  type: SourceField['type']
  role?: Role
  className?: string
}) {
  const Icon = icons[type]
  return (
    <span
      aria-hidden
      data-field-role={role}
      data-field-type={type}
      className={cn('inline-flex size-4 shrink-0 items-center justify-center', fieldTone[role].ink, className)}
    >
      <Icon strokeWidth={1.75} className={type === 'number' ? 'size-4' : 'size-3.5'} />
    </span>
  )
}

export function FieldIcon({ field, role = sourceFieldRole(field) }: { field: SourceField; role?: Role }) {
  return <FieldTypeIcon type={field.type} role={role} />
}
