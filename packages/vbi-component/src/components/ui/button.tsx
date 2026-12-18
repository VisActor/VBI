import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { forwardRef } from 'react'

import { cn } from '../../lib/utils'

const styledButtonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-hidden border border-transparent bg-clip-padding focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        outline:
          'border-border hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground dark:bg-input/30 dark:hover:bg-accent dark:aria-expanded:bg-accent',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_8%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: 'h-7 rounded-md gap-1 px-2.5 text-xs has-[>svg]:px-2',
        sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonVariants = Omit<VariantProps<typeof styledButtonVariants>, 'variant'> & {
  variant?: VariantProps<typeof styledButtonVariants>['variant'] | 'embedded'
}

function buttonVariants({ variant, size, className }: ButtonVariants & { className?: string } = {}) {
  return cn(
    variant === 'embedded'
      ? 'cursor-pointer focus-visible:outline focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'
      : styledButtonVariants({ variant, size }),
    className,
  )
}

function ButtonBase(
  {
    className,
    variant,
    size,
    asChild = false,
    ...props
  }: React.ComponentProps<'button'> & ButtonVariants & { asChild?: boolean },
  ref: React.Ref<HTMLButtonElement>,
) {
  const Comp = asChild ? Slot : 'button'

  return <Comp data-slot='button' className={buttonVariants({ variant, size, className })} ref={ref} {...props} />
}

const Button = forwardRef(ButtonBase)

export { Button, buttonVariants }
