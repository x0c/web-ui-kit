import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export interface SegmentedOption<T extends string = string> {
  value: T
  label: ReactNode
  icon?: LucideIcon
  disabled?: boolean
}

export interface SegmentedControlProps<T extends string = string> {
  value: T
  onValueChange: (value: T) => void
  options: readonly SegmentedOption<T>[]
  size?: 'sm' | 'default'
  ariaLabel?: string
  className?: string
}

/** Compact Flat Monochrome segmented switcher for mutually exclusive modes or time windows. */
export function SegmentedControl<T extends string = string>({
  value,
  onValueChange,
  options,
  size = 'default',
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <fieldset
      aria-label={ariaLabel}
      data-slot="segmented-control"
      className={cn(
        'inline-flex max-w-full items-center overflow-x-auto overscroll-x-contain rounded-md border border-border bg-muted/60 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        size === 'sm' ? 'h-8' : 'h-9',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        const Icon = opt.icon
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            disabled={opt.disabled}
            onClick={() => !opt.disabled && onValueChange(opt.value)}
            className={cn(
              'inline-flex h-full cursor-pointer items-center justify-center gap-1.5 rounded-sm font-medium whitespace-nowrap transition-[background-color,color] outline-none select-none',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground disabled:pointer-events-none disabled:opacity-45',
              size === 'sm' ? 'px-2.5 text-xs' : 'px-3 text-[13px]',
              active
                ? 'bg-background text-foreground ring-1 ring-border/70 shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {Icon && <Icon className="size-3.5 shrink-0" />}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </fieldset>
  )
}
