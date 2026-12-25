import { Command } from 'cmdk'
import { Check, ChevronsUpDown, Search, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '../primitives/popover'

export interface ComboboxOption {
  value: string
  label: string
  description?: string
  keywords?: string[]
  disabled?: boolean
}

export interface ComboboxProps {
  options: readonly ComboboxOption[]
  value: string | string[]
  onChange: (value: string | string[]) => void
  multiple?: boolean
  placeholder?: string
  searchPlaceholder?: string
  emptyLabel?: string
  clearLabel?: string
  selectedCountLabel?: (count: number) => string
  clearable?: boolean
  disabled?: boolean
  size?: 'sm' | 'default'
  ariaLabel?: string
  className?: string
  contentClassName?: string
}

/** Searchable single- or multi-select combobox built on Radix Popover + cmdk. */
export function Combobox({
  options,
  value,
  onChange,
  multiple = false,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyLabel = 'No matching options.',
  clearLabel = 'Clear selection',
  selectedCountLabel = (count) => `${count} selected`,
  clearable = false,
  disabled = false,
  size = 'default',
  ariaLabel,
  className,
  contentClassName,
}: ComboboxProps) {
  const [open, setOpen] = useState(false)
  const selectedValues = Array.isArray(value) ? value : value ? [value] : []
  const selectedSet = new Set(selectedValues)
  const selectedOptions = options.filter((o) => selectedSet.has(o.value))

  const toggleValue = (nextVal: string) => {
    if (multiple) {
      const next = selectedSet.has(nextVal)
        ? selectedValues.filter((v) => v !== nextVal)
        : [...selectedValues, nextVal]
      onChange(next)
    } else {
      onChange(nextVal === value && clearable ? '' : nextVal)
      setOpen(false)
    }
  }

  let displayLabel: ReactNode = <span className="block truncate text-muted-foreground">{placeholder}</span>
  if (selectedOptions.length === 1) {
    displayLabel = <span className="block truncate">{selectedOptions[0].label}</span>
  } else if (selectedOptions.length > 1) {
    displayLabel = <span className="block truncate tabular">{selectedCountLabel(selectedOptions.length)}</span>
  }

  const showClear = clearable && selectedValues.length > 0 && !disabled

  return (
    <div className={cn('relative w-full min-w-0', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={ariaLabel}
            disabled={disabled}
            className={cn(
              'w-full min-w-0 justify-between gap-2 font-normal',
              size === 'sm' ? 'h-9 px-2.5 text-sm sm:h-8 sm:text-xs' : 'h-9 px-3 text-sm',
            )}
          >
            <span className={cn('min-w-0 flex-1 text-left', clearable && 'pr-8 sm:pr-6')}>{displayLabel}</span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className={cn('w-(--radix-popover-trigger-width) min-w-[220px] p-0', contentClassName)}>
          <Command className="flex w-full flex-col bg-popover text-popover-foreground">
            <div className="flex h-9 items-center gap-2 border-b border-border px-2.5">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <Command.Input
                placeholder={searchPlaceholder}
                className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground/70 sm:text-xs"
              />
            </div>
            <Command.List className="max-h-60 overflow-y-auto overscroll-contain p-1">
              <Command.Empty className="py-5 text-center text-xs text-muted-foreground">
                {emptyLabel}
              </Command.Empty>
              {options.map((opt) => {
                const checked = selectedSet.has(opt.value)
                return (
                  <Command.Item
                    key={opt.value}
                    disabled={opt.disabled}
                    value={[opt.label, opt.value, opt.description ?? '', ...(opt.keywords ?? [])].join(' ')}
                    onSelect={() => !opt.disabled && toggleValue(opt.value)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2.5 text-sm outline-none select-none sm:py-1.5 sm:text-xs',
                      'data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground',
                      opt.disabled && 'pointer-events-none opacity-45',
                    )}
                  >
                    <span className="flex size-3.5 shrink-0 items-center justify-center">
                      {checked && <Check className="size-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{opt.label}</span>
                      {opt.description && (
                        <span className="block truncate text-[11px] text-muted-foreground">{opt.description}</span>
                      )}
                    </span>
                  </Command.Item>
                )
              })}
            </Command.List>
          </Command>
        </PopoverContent>
      </Popover>
      {showClear && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => onChange(multiple ? [] : '')}
          className="absolute top-1/2 right-7 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground sm:size-6"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}
