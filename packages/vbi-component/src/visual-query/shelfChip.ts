export const shelfChipClass = {
  container:
    'inline-flex h-6 min-w-0 max-w-full items-center rounded-full pr-0.5 transition-[background-color,box-shadow]',
  trigger:
    'h-6 min-w-0 shrink justify-start gap-1 rounded-full border-0 pl-2 pr-1 has-[>svg]:pl-2 has-[>svg]:pr-1 font-normal hover:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent',
  groupTrigger:
    'h-6 min-w-0 shrink justify-start gap-1.5 rounded-full border-0 pl-[3px] pr-1 font-normal hover:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent',
  removeButton:
    'size-5 shrink-0 rounded-full border-0 text-muted-foreground/75 hover:bg-foreground/14 hover:text-foreground dark:hover:bg-white/18',
} as const
