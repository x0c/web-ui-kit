import { Loader2 } from 'lucide-react'
import { Children, isValidElement, type ComponentProps } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'

function extractIconSizeClasses(className: unknown): string | undefined {
  if (typeof className !== 'string') return undefined
  const tokens = className
    .split(/\s+/)
    .filter((tok) => /^(?:size-|w-|h-)/.test(tok))
  return tokens.length > 0 ? tokens.join(' ') : undefined
}

/** Button that shows a spinner without changing button width or duplicating a leading icon while `pending`. */
export function LoadingButton({
  pending,
  disabled,
  className,
  children,
  ...props
}: ComponentProps<typeof Button> & { pending?: boolean }) {
  const items = Children.toArray(children)
  const first = items[0]
  const firstProps = isValidElement(first) ? (first.props as { children?: unknown; className?: unknown }) : null
  const hasLeadingIcon =
    items.length >= 2 &&
    isValidElement(first) &&
    firstProps?.children == null &&
    (typeof first.type !== 'string' || first.type === 'svg')

  if (hasLeadingIcon) {
    const iconSize = extractIconSizeClasses(firstProps?.className)
    return (
      <Button
        disabled={disabled || pending}
        aria-busy={pending || undefined}
        className={className}
        {...props}
      >
        {pending ? (
          <Loader2
            aria-hidden="true"
            className={cn(iconSize, 'animate-spin motion-reduce:animate-none')}
          />
        ) : (
          first
        )}
        {items.slice(1)}
      </Button>
    )
  }

  const fallbackSpinnerSize =
    props.size === 'xs' || props.size === 'icon-xs'
      ? 'size-3'
      : props.size === 'sm' || props.size === 'icon-sm'
        ? 'size-3.5'
        : 'size-4'

  return (
    <Button
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn('relative', className)}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center gap-2', pending && 'invisible')}>
        {children}
      </span>
      {pending && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <Loader2 className={cn(fallbackSpinnerSize, 'animate-spin motion-reduce:animate-none')} />
        </span>
      )}
    </Button>
  )
}
