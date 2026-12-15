import { CheckCircle2, CircleAlert, Info } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Toaster as Sonner, toast } from 'sonner'
import { errorMessage } from '../lib/utils'

export { toast } from 'sonner'

export interface ToastUndoOptions {
  /** Optional stable toast ID to coalesce rapid consecutive actions and reset the undo timer. */
  id?: string | number
  message: ReactNode
  description?: ReactNode
  undoLabel?: string
  /** Window in ms before the action is finalized (default 5000ms, within 4-7s guideline). */
  duration?: number
  onUndo: () => void | Promise<void>
  /** Optional commit callback invoked once when the toast dismisses without undo. */
  onCommit?: () => void | Promise<void>
  onError?: (err: unknown) => void
  errorFallback?: string
}

/**
 * Reversible action feedback toast: gives the user a 4-7s undo window, supports coalescing
 * consecutive actions via a shared `id`, and guarantees onUndo and onCommit run at most once.
 */
export function toastUndo({
  id,
  message,
  description,
  undoLabel = 'Undo',
  duration = 5000,
  onUndo,
  onCommit,
  onError,
  errorFallback = 'Action failed',
}: ToastUndoOptions): string | number {
  let settled = false

  const handleError = (err: unknown) => {
    if (onError) {
      onError(err)
    } else {
      toast.error(errorMessage(err, errorFallback))
    }
  }

  const finalizeCommit = () => {
    if (settled) return
    settled = true
    if (onCommit) {
      void Promise.resolve(onCommit()).catch(handleError)
    }
  }

  return toast(message, {
    id,
    description,
    duration,
    action: {
      label: undoLabel,
      onClick: () => {
        if (settled) return
        settled = true
        void Promise.resolve(onUndo()).catch(handleError)
      },
    },
    onAutoClose: finalizeCommit,
    onDismiss: finalizeCommit,
  })
}

export function Toaster({
  position = 'bottom-center',
  duration = 5000,
  gap = 8,
  toastOptions,
  icons,
  ...props
}: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      position={position}
      duration={duration}
      gap={gap}
      mobileOffset={{ bottom: 'max(16px, env(safe-area-inset-bottom))', left: 12, right: 12 }}
      icons={{
        success: <CheckCircle2 className="size-4 text-success" />,
        error: <CircleAlert className="size-4 text-destructive" />,
        info: <Info className="size-4 text-muted-foreground" />,
        ...icons,
      }}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast:
            '!rounded-lg !border !border-border !bg-popover !text-popover-foreground !shadow-popover !text-[13px] !font-medium !gap-2.5 !px-4 !py-3',
          actionButton:
            '!rounded-md !bg-primary !text-primary-foreground !text-xs !font-medium !px-2.5 !h-7 !cursor-pointer hover:!opacity-90',
          cancelButton:
            '!rounded-md !border !border-border !bg-background !text-foreground !text-xs !font-medium !px-2.5 !h-7 !cursor-pointer',
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  )
}
