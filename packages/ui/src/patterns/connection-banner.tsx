import { AlertTriangle, Loader2, RefreshCw, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'

/** User-impacting connectivity states only (transient self-healing background sync stays silent). */
export type ConnectionStatus = 'offline' | 'reconnecting' | 'degraded'

export interface ConnectionBannerProps {
  status: ConnectionStatus
  message?: ReactNode
  pendingCount?: number
  pendingLabel?: (count: number) => string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}

const DEFAULT_MESSAGES: Record<ConnectionStatus, string> = {
  offline: 'Offline — changes stay local until connection returns.',
  reconnecting: 'Live updates paused while reconnecting…',
  degraded: 'Connection degraded — some updates may be delayed.',
}

const TONE_CLASSES: Record<ConnectionStatus, string> = {
  offline: 'border-border bg-muted/70 text-foreground',
  reconnecting: 'border-border bg-muted/50 text-foreground',
  degraded: 'border-warning/30 bg-warning-soft text-foreground',
}

/** Restrained connectivity strip for user-impacting offline, interrupted-stream, or degraded states. */
export function ConnectionBanner({
  status,
  message,
  pendingCount,
  pendingLabel = (count) => `${count} pending`,
  onRetry,
  retryLabel = 'Retry',
  className,
}: ConnectionBannerProps) {
  return (
    <div
      role={status === 'offline' ? 'alert' : 'status'}
      data-slot="connection-banner"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium',
        TONE_CLASSES[status],
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {status === 'offline' ? (
          <WifiOff className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : status === 'degraded' ? (
          <AlertTriangle className="size-3.5 shrink-0 text-warning" aria-hidden="true" />
        ) : (
          <Loader2
            className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        <span className="truncate">{message ?? DEFAULT_MESSAGES[status]}</span>
        {typeof pendingCount === 'number' && pendingCount > 0 && (
          <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground tabular">
            {pendingLabel(pendingCount)}
          </span>
        )}
      </div>
      {onRetry && (
        <Button type="button" variant="outline" size="xs" onClick={onRetry} className="shrink-0 bg-background">
          <RefreshCw className="size-3" />
          {retryLabel}
        </Button>
      )}
    </div>
  )
}
