import { AlertTriangle, ChevronDown, RotateCcw } from 'lucide-react'
import { Component, useState, type ErrorInfo, type ReactNode } from 'react'
import { cn, errorMessage } from '../lib/utils'
import { Button } from '../primitives/button'
import { CopyButton } from './copy-button'

export interface ErrorStateProps {
  title?: ReactNode
  /** Optional concise, actionable reason. Avoid restating the title. */
  description?: ReactNode
  /** Raw technical diagnostics disclosed on demand behind the Details toggle with one-click copy. */
  details?: string
  onRetry?: () => void
  retryLabel?: string
  detailsLabel?: string
  copyDetailsLabel?: string
  copiedDetailsLabel?: string
  /** Compact inline row layout for attaching calm error feedback beside an affected section or card. */
  compact?: boolean
  fullHeight?: boolean
  className?: string
}

/**
 * Calm, progressive-disclosure error surface:
 * Layer 1 shows a restrained icon, brief factual title, optional retry, and Details toggle.
 * Layer 2 discloses raw technical details with one-click copy on demand.
 */
export function ErrorState({
  title = 'Something went wrong',
  description,
  details,
  onRetry,
  retryLabel = 'Try again',
  detailsLabel = 'Details',
  copyDetailsLabel = 'Copy details',
  copiedDetailsLabel,
  compact = false,
  fullHeight = false,
  className,
}: ErrorStateProps) {
  const [showDetails, setShowDetails] = useState(false)

  if (compact) {
    return (
      <div
        role="alert"
        data-slot="error-state"
        className={cn('rounded-lg border border-border bg-muted/45 px-3.5 py-2.5 text-sm', className)}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">{title}</span>
            {description && <span className="truncate text-xs text-muted-foreground">{description}</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {details && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setShowDetails((v) => !v)}
                aria-expanded={showDetails}
              >
                <span>{detailsLabel}</span>
                <ChevronDown className={cn('size-3 transition-transform', showDetails && 'rotate-180')} />
              </Button>
            )}
            {onRetry && (
              <Button type="button" variant="outline" size="xs" onClick={onRetry}>
                <RotateCcw className="size-3" />
                {retryLabel}
              </Button>
            )}
          </div>
        </div>
        {details && showDetails && (
          <div className="relative mt-2.5">
            <pre className="max-h-40 overflow-auto overscroll-contain rounded-md border border-border bg-background p-2.5 pr-10 text-left font-mono text-[11px] leading-4 break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-muted-foreground">
              {details}
            </pre>
            <CopyButton
              value={details}
              label={copyDetailsLabel}
              copiedLabel={copiedDetailsLabel}
              className="absolute top-1.5 right-1.5 size-6 text-muted-foreground hover:text-foreground"
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      role="alert"
      data-slot="error-state"
      className={cn(
        'grid place-items-center px-6 py-12',
        fullHeight && 'min-h-svh',
        className,
      )}
    >
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-3.5 grid size-10 place-items-center rounded-full border border-border bg-muted text-destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        {(onRetry || details) && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {onRetry && (
              <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                <RotateCcw className="size-3.5" />
                {retryLabel}
              </Button>
            )}
            {details && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowDetails((v) => !v)}
                aria-expanded={showDetails}
              >
                <span>{detailsLabel}</span>
                <ChevronDown className={cn('size-3.5 transition-transform', showDetails && 'rotate-180')} />
              </Button>
            )}
          </div>
        )}
        {details && showDetails && (
          <div className="relative mt-3 w-full">
            <pre className="max-h-40 overflow-auto overscroll-contain rounded-md border border-border bg-muted/60 p-3 pr-10 text-left font-mono text-[11px] leading-4 break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-muted-foreground">
              {details}
            </pre>
            <CopyButton
              value={details}
              label={copyDetailsLabel}
              copiedLabel={copiedDetailsLabel}
              className="absolute top-2 right-2 size-6 text-muted-foreground hover:text-foreground"
            />
          </div>
        )}
      </div>
    </div>
  )
}

export interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode | ((args: { error: Error; reset: () => void }) => ReactNode)
  onError?: (error: Error, info: ErrorInfo) => void
  onReset?: () => void
  title?: ReactNode
  retryLabel?: string
  compact?: boolean
}

interface ErrorBoundaryState {
  error: Error | null
}

/** React render error boundary defaulting to @x0c/ui ErrorState. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info)
  }

  reset = () => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (typeof this.props.fallback === 'function') {
      return this.props.fallback({ error, reset: this.reset })
    }
    if (this.props.fallback !== undefined) {
      return this.props.fallback
    }
    return (
      <ErrorState
        title={this.props.title}
        description={errorMessage(error)}
        details={error.stack}
        onRetry={this.reset}
        retryLabel={this.props.retryLabel}
        compact={this.props.compact}
      />
    )
  }
}
