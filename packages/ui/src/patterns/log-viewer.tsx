import { ArrowDown, Search, X } from 'lucide-react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Input } from '../primitives/input'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  id: string
  timestamp?: string
  level: LogLevel
  source?: string
  message: string
}

export interface LogViewerLabels {
  all?: string
  searchPlaceholder?: string
  clearSearch?: string
  empty?: string
  jumpToLatest?: string
}

export interface LogViewerProps {
  entries: readonly LogEntry[]
  autoScroll?: boolean
  maxHeightClassName?: string
  searchable?: boolean
  labels?: LogViewerLabels
  className?: string
}

const LEVELS: readonly ('all' | LogLevel)[] = ['all', 'debug', 'info', 'warn', 'error']

const LogEntryRow = memo(function LogEntryRow({ entry }: { entry: LogEntry }) {
  return (
    <div
      className="flex items-start gap-2.5 px-3 py-1.5 hover:bg-muted/35"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 28px' }}
    >
      {entry.timestamp && (
        <span className="shrink-0 text-muted-foreground/75 tabular">{entry.timestamp}</span>
      )}
      <span className={cn('w-11 shrink-0 font-semibold uppercase', LEVEL_STYLES[entry.level])}>
        {entry.level}
      </span>
      {entry.source && (
        <span className="shrink-0 rounded bg-muted px-1.5 text-[11px] text-muted-foreground">
          {entry.source}
        </span>
      )}
      <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-foreground">{entry.message}</span>
    </div>
  )
})

const LEVEL_STYLES: Record<LogLevel, string> = {
  debug: 'text-muted-foreground',
  info: 'text-foreground/80',
  warn: 'text-warning',
  error: 'text-destructive',
}

/** Lightweight streaming log viewer with level filtering, search, and auto-scroll pause on manual scroll up. */
export function LogViewer({
  entries,
  autoScroll = true,
  maxHeightClassName = 'h-72',
  searchable = true,
  labels,
  className,
}: LogViewerProps) {
  const [level, setLevel] = useState<'all' | LogLevel>('all')
  const [query, setQuery] = useState('')
  const [pinnedToBottom, setPinnedToBottom] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (level !== 'all' && entry.level !== level) return false
      if (!q) return true
      return (
        entry.message.toLowerCase().includes(q) ||
        (entry.source?.toLowerCase().includes(q) ?? false) ||
        entry.level.includes(q)
      )
    })
  }, [entries, level, query])

  useEffect(() => {
    const el = containerRef.current
    if (!autoScroll || !pinnedToBottom || !el || filtered.length === 0) return
    el.scrollTop = el.scrollHeight
  }, [filtered.length, autoScroll, pinnedToBottom])

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setPinnedToBottom(distanceFromBottom <= 24)
  }

  const jumpToLatest = () => {
    const el = containerRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    setPinnedToBottom(true)
  }

  return (
    <div
      data-slot="log-viewer"
      className={cn('relative overflow-hidden rounded-lg border border-border bg-card', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/45 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {LEVELS.map((lv) => {
            const active = level === lv
            return (
              <button
                key={lv}
                type="button"
                aria-pressed={active}
                onClick={() => setLevel(lv)}
                className={cn(
                  'h-6 cursor-pointer rounded-sm px-2 text-[11px] font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground',
                  active
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {lv === 'all' ? (labels?.all ?? 'All') : lv}
              </button>
            )
          })}
        </div>
        {searchable && (
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                if (e.key === 'Escape' && query) {
                  e.preventDefault()
                  setQuery('')
                }
              }}
              placeholder={labels?.searchPlaceholder ?? 'Filter logs…'}
              className="h-9 pr-9 pl-7 text-base sm:h-7 sm:pr-7 sm:text-xs"
            />
            {query && (
              <button
                type="button"
                aria-label={labels?.clearSearch ?? 'Clear filter'}
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-0.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground sm:right-0.5 sm:size-6"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className={cn('overflow-y-auto overscroll-contain bg-background font-mono text-xs leading-5', maxHeightClassName)}
      >
        {filtered.length === 0 ? (
          <div className="flex h-full min-h-24 items-center justify-center text-muted-foreground">
            {labels?.empty ?? 'No matching log entries.'}
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map((entry) => (
              <LogEntryRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {autoScroll && !pinnedToBottom && filtered.length > 0 && (
        <div className="pointer-events-none absolute right-3 bottom-3">
          <Button
            type="button"
            size="xs"
            variant="secondary"
            onClick={jumpToLatest}
            className="pointer-events-auto border border-border shadow-popover"
          >
            <ArrowDown className="size-3" />
            {labels?.jumpToLatest ?? 'Latest'}
          </Button>
        </div>
      )}
    </div>
  )
}
