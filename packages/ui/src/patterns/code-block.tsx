import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { CopyButton } from './copy-button'

export interface CodeBlockProps {
  code: string
  title?: ReactNode
  language?: string
  showLineNumbers?: boolean
  copyable?: boolean
  copyLabel?: string
  copiedLabel?: string
  copyFailedLabel?: string
  collapsible?: boolean
  defaultExpanded?: boolean
  collapsedMaxHeightClassName?: string
  expandLabel?: string
  collapseLabel?: string
  className?: string
}

/** Lightweight Flat Monochrome code, SQL, JSON, or webhook payload viewer with copy and whole-row collapse toggle. */
export function CodeBlock({
  code,
  title,
  language,
  showLineNumbers = false,
  copyable = true,
  copyLabel,
  copiedLabel,
  copyFailedLabel,
  collapsible = false,
  defaultExpanded = false,
  collapsedMaxHeightClassName = 'max-h-56',
  expandLabel = 'Expand',
  collapseLabel = 'Collapse',
  className,
}: CodeBlockProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const lines = code.split('\n')
  const showHeader = Boolean(title || language || copyable || collapsible)

  const headerMeta = (
    <>
      {title && <span className="truncate font-medium text-foreground">{title}</span>}
      {language && (
        <span className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase">
          {language}
        </span>
      )}
    </>
  )

  return (
    <div
      data-slot="code-block"
      className={cn('overflow-hidden rounded-lg border border-border bg-muted/45', className)}
    >
      {showHeader && (
        <div className="flex min-h-9 items-center justify-between gap-2 border-b border-border bg-muted/60 pr-2 pl-3">
          {collapsible ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 py-1 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
            >
              <span className="flex min-w-0 items-center gap-2">{headerMeta}</span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium">
                {expanded ? <ChevronUp className="size-3.5" aria-hidden="true" /> : <ChevronDown className="size-3.5" aria-hidden="true" />}
                <span>{expanded ? collapseLabel : expandLabel}</span>
              </span>
            </button>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-2 py-1 text-xs text-muted-foreground">
              {headerMeta}
            </div>
          )}
          {copyable && (
            <CopyButton
              value={code}
              label={copyLabel}
              copiedLabel={copiedLabel}
              copyFailedLabel={copyFailedLabel}
              className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
            />
          )}
        </div>
      )}
      <div
        className={cn(
          'overflow-x-auto overscroll-x-contain',
          collapsible && !expanded && cn(collapsedMaxHeightClassName, 'overflow-y-auto overscroll-y-contain'),
        )}
      >
        <pre className="p-3 font-mono text-[12.5px] leading-5 text-foreground">
          {showLineNumbers ? (
            <code className="grid">
              {lines.map((line, i) => (
                <span key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span aria-hidden className="min-w-6 text-right text-muted-foreground/60 select-none tabular">
                    {i + 1}
                  </span>
                  <span>{line || ' '}</span>
                </span>
              ))}
            </code>
          ) : (
            <code>{code}</code>
          )}
        </pre>
      </div>
    </div>
  )
}
