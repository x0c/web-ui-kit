import { useId } from 'react'
import { cn } from '../lib/utils'

export type SparklineTone = 'default' | 'success' | 'warning' | 'danger' | 'muted'

export interface SparklineProps {
  data: readonly number[]
  width?: number
  height?: number
  strokeWidth?: number
  tone?: SparklineTone
  fill?: boolean
  ariaLabel?: string
  className?: string
}

const TONE_CLASS: Record<SparklineTone, string> = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
  muted: 'text-muted-foreground',
}

/** Zero-dependency pure SVG inline trend sparkline for KPI cards and monitoring tables. */
export function Sparkline({
  data,
  width = 96,
  height = 24,
  strokeWidth = 1.5,
  tone = 'default',
  fill = true,
  ariaLabel,
  className,
}: SparklineProps) {
  const gradId = `x0c-spark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  if (data.length === 0) {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden={!ariaLabel}
        aria-label={ariaLabel}
        className={cn('inline-block shrink-0 text-border', className)}
      >
        <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke="currentColor" strokeWidth={1} strokeDasharray="2 2" />
      </svg>
    )
  }

  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min
  const pad = Math.max(2, strokeWidth)
  const innerW = Math.max(1, width - pad * 2)
  const innerH = Math.max(1, height - pad * 2)

  const points = data.map((val, idx) => {
    const x = data.length === 1 ? width / 2 : pad + (idx / (data.length - 1)) * innerW
    const y = span === 0 ? height / 2 : pad + (1 - (val - min) / span) * innerH
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) }
  })

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const areaPath =
    points.length > 1
      ? `${linePath} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`
      : ''

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={!ariaLabel}
      className={cn('inline-block shrink-0 overflow-visible', TONE_CLASS[tone], className)}
    >
      {fill && areaPath && (
        <>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradId})`} />
        </>
      )}
      <path
        d={linePath}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
