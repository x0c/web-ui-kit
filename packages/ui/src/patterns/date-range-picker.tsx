import { Calendar, X } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Input } from '../primitives/input'
import { Popover, PopoverContent, PopoverTrigger } from '../primitives/popover'

export interface DateRangeValue {
  /** ISO date ('YYYY-MM-DD') or datetime-local ('YYYY-MM-DDTHH:mm') string. */
  from: string
  to: string
  presetId?: string
}

export interface DateRangePreset {
  id: string
  label: string
  getRange: () => { from: string; to: string }
}

export interface DateRangePickerLabels {
  placeholder?: string
  from?: string
  to?: string
  presets?: string
  apply?: string
  clear?: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatLocalInput(d: Date, includeTime: boolean): string {
  const datePart = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  if (!includeTime) return datePart
  return `${datePart}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function createDefaultDatePresets(includeTime = false): DateRangePreset[] {
  const makeRelative = (hours: number) => () => {
    const end = new Date()
    const start = new Date(end.getTime() - hours * 3600 * 1000)
    return {
      from: formatLocalInput(start, includeTime),
      to: formatLocalInput(end, includeTime),
    }
  }
  return [
    ...(includeTime ? [{ id: '1h', label: 'Last 1h', getRange: makeRelative(1) }] : []),
    { id: '24h', label: 'Last 24h', getRange: makeRelative(24) },
    { id: '7d', label: 'Last 7d', getRange: makeRelative(24 * 7) },
    { id: '30d', label: 'Last 30d', getRange: makeRelative(24 * 30) },
  ]
}

export interface DateRangePickerProps {
  value: DateRangeValue | null
  onChange: (value: DateRangeValue | null) => void
  includeTime?: boolean
  presets?: readonly DateRangePreset[]
  labels?: DateRangePickerLabels
  size?: 'sm' | 'default'
  ariaLabel?: string
  className?: string
}

/** Lightweight Flat Monochrome date/time range picker with quick presets and zero heavy date library deps. */
export function DateRangePicker({
  value,
  onChange,
  includeTime = false,
  presets,
  labels,
  size = 'sm',
  ariaLabel,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false)
  const [draftFrom, setDraftFrom] = useState(value?.from ?? '')
  const [draftTo, setDraftTo] = useState(value?.to ?? '')

  const resolvedPresets = presets ?? createDefaultDatePresets(includeTime)
  const activePreset = value?.presetId
    ? resolvedPresets.find((p) => p.id === value.presetId)
    : undefined

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setDraftFrom(value?.from ?? '')
      setDraftTo(value?.to ?? '')
    }
    setOpen(next)
  }

  const displayText = activePreset
    ? activePreset.label
    : value?.from || value?.to
      ? `${value.from || '…'} → ${value.to || '…'}`
      : (labels?.placeholder ?? 'Date range')

  const inputType = includeTime ? 'datetime-local' : 'date'

  return (
    <div className={cn('relative inline-flex min-w-0 items-center', className)}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-label={ariaLabel}
            className={cn(
              'w-full min-w-0 justify-start gap-2 font-normal tabular',
              size === 'sm' ? 'h-9 px-2.5 text-sm sm:h-8 sm:text-xs' : 'h-9 px-3 text-sm',
              'pr-9 sm:pr-8',
              !value && 'text-muted-foreground',
            )}
          >
            <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{displayText}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(312px,calc(100vw-1rem))] space-y-3 p-3">
        {resolvedPresets.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-muted-foreground">
              {labels?.presets ?? 'Quick range'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {resolvedPresets.map((preset) => {
                const isSelected = value?.presetId === preset.id
                return (
                  <Button
                    key={preset.id}
                    type="button"
                    size="xs"
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => {
                      const next = preset.getRange()
                      onChange({ ...next, presetId: preset.id })
                      setOpen(false)
                    }}
                  >
                    {preset.label}
                  </Button>
                )
              })}
            </div>
          </div>
        )}
        <div className="grid gap-2 border-t border-border pt-3">
          <label className="grid gap-1 text-xs">
            <span className="text-muted-foreground">{labels?.from ?? 'From'}</span>
            <Input
              type={inputType}
              value={draftFrom}
              onChange={(e) => setDraftFrom(e.target.value)}
              className="h-9 text-base tabular sm:h-8 sm:text-xs"
            />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="text-muted-foreground">{labels?.to ?? 'To'}</span>
            <Input
              type={inputType}
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              className="h-9 text-base tabular sm:h-8 sm:text-xs"
            />
          </label>
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              onChange(null)
              setOpen(false)
            }}
          >
            {labels?.clear ?? 'Clear'}
          </Button>
          <Button
            type="button"
            size="xs"
            onClick={() => {
              if (!draftFrom && !draftTo) {
                onChange(null)
              } else {
                onChange({ from: draftFrom, to: draftTo })
              }
              setOpen(false)
            }}
          >
            {labels?.apply ?? 'Apply'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
      {value && (
        <button
          type="button"
          aria-label={labels?.clear ?? 'Clear'}
          onClick={() => onChange(null)}
          className="absolute top-1/2 right-0.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground sm:right-1 sm:size-6"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}
