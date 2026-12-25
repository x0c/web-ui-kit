import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { toast } from './toaster'

export async function copyText(text: string, copyFailedLabel = 'Unable to copy to clipboard'): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      ta.style.pointerEvents = 'none'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (ok) return true
    }
    toast.error(copyFailedLabel)
    return false
  } catch {
    toast.error(copyFailedLabel)
    return false
  }
}

/** Icon button that copies `value` and confirms with a brief check mark. */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  copyFailedLabel,
  className,
  showLabel = false,
}: {
  value: string
  label?: string
  copiedLabel?: string
  copyFailedLabel?: string
  className?: string
  showLabel?: boolean
}) {
  const [done, setDone] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? 'sm' : 'icon-sm'}
      className={cn(className)}
      aria-label={done ? copiedLabel : label}
      title={!showLabel ? (done ? copiedLabel : label) : undefined}
      onClick={async () => {
        if (await copyText(value, copyFailedLabel)) {
          setDone(true)
          if (timerRef.current !== null) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => {
            timerRef.current = null
            setDone(false)
          }, 1400)
        }
      }}
    >
      {done ? <Check aria-hidden="true" className="text-success" /> : <Copy aria-hidden="true" />}
      {showLabel && (
        <span className="inline-grid">
          <span className={cn('col-start-1 row-start-1', done && 'invisible')} aria-hidden={done || undefined}>
            {label}
          </span>
          <span className={cn('col-start-1 row-start-1', !done && 'invisible')} aria-hidden={!done || undefined}>
            {copiedLabel}
          </span>
        </span>
      )}
    </Button>
  )
}
