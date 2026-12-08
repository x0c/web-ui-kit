import type { ReactNode } from 'react'
import { cn } from '../lib/utils'
import { CopyButton } from './copy-button'

export interface DescriptionItem {
  label: ReactNode
  value?: ReactNode
  mono?: boolean
  copyValue?: string
  copyLabel?: string
  span?: 1 | 2
}

export interface DescriptionListProps {
  items: readonly DescriptionItem[]
  columns?: 1 | 2
  emptyLabel?: string
  className?: string
}

/** Structured key-value summary grid for entity details, metadata, and inspect drawers. */
export function DescriptionList({
  items,
  columns = 2,
  emptyLabel = '—',
  className,
}: DescriptionListProps) {
  return (
    <dl
      data-slot="description-list"
      className={cn(
        'grid gap-x-6 gap-y-4',
        columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1',
        className,
      )}
    >
      {items.map((item, idx) => {
        const isEmpty = item.value === null || item.value === undefined || item.value === ''
        return (
          <div
            key={typeof item.label === 'string' ? item.label : idx}
            className={cn('min-w-0', columns === 2 && item.span === 2 && 'sm:col-span-2')}
          >
            <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
            <dd
              className={cn(
                'mt-1 flex items-center gap-1.5 text-sm text-foreground',
                item.mono && 'font-mono text-[13px] tabular',
              )}
            >
              <span className={cn('min-w-0 [overflow-wrap:anywhere]', isEmpty && 'text-muted-foreground')}>
                {isEmpty ? emptyLabel : item.value}
              </span>
              {item.copyValue && (
                <CopyButton
                  value={item.copyValue}
                  label={item.copyLabel}
                  className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
                />
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
