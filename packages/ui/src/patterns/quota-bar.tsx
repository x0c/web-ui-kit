import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export type QuotaBarTone = 'auto' | 'default' | 'success' | 'warning' | 'danger'

export interface QuotaBarProps {
  value: number
  max?: number
  label?: ReactNode
  valueLabel?: ReactNode
  tone?: QuotaBarTone
  warningThreshold?: number
  dangerThreshold?: number
  size?: 'sm' | 'default'
  className?: string
}

/** Flat Monochrome progress and quota utilization bar with semantic threshold coloring. */
export function QuotaBar({
  value,
  max = 100,
  label,
  valueLabel,
  tone = 'auto',
  warningThreshold = 0.75,
  dangerThreshold = 0.9,
  size = 'default',
  className,
}: QuotaBarProps) {
  const safeMax = max > 0 ? max : 100
  const ratio = Math.max(0, Math.min(1, value / safeMax))
  const pct = Math.round(ratio * 100)

  const resolvedTone =
    tone === 'auto'
      ? ratio >= dangerThreshold
        ? 'danger'
        : ratio >= warningThreshold
          ? 'warning'
          : 'default'
      : tone

  const fillClass =
    resolvedTone === 'danger'
      ? 'bg-destructive'
      : resolvedTone === 'warning'
        ? 'bg-warning'
        : resolvedTone === 'success'
          ? 'bg-success'
          : 'bg-primary'

  return (
    <div data-slot="quota-bar" className={cn('space-y-1.5', className)}>
      {(label || valueLabel !== undefined) && (
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="truncate font-medium text-foreground">{label}</span>
          <span className="shrink-0 text-muted-foreground tabular">{valueLabel ?? `${pct}%`}</span>
        </div>
      )}
      <div className="relative">
        <progress
          value={Math.max(0, Math.min(safeMax, value))}
          max={safeMax}
          aria-label={typeof label === 'string' ? label : undefined}
          className="sr-only"
        />
        <div
          aria-hidden="true"
          className={cn(
            'w-full overflow-hidden rounded-full bg-muted',
            size === 'sm' ? 'h-1.5' : 'h-2',
          )}
        >
          <div
            className={cn('h-full rounded-full transition-[width] duration-200', fillClass)}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  )
}
