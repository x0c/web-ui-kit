import { Loader2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { errorMessage } from '../lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../primitives/alert-dialog'
import { toast } from './toaster'

export interface ConfirmActionProps {
  trigger: ReactNode
  title: string
  description?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  errorFallback?: string
  destructive?: boolean
  onConfirm: () => Promise<unknown>
  onError?: (err: unknown) => void
}

/** Protective confirmation for irreversible or disruptive actions with synchronous double-activation guard. */
export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  errorFallback = 'Request failed',
  destructive = true,
  onConfirm,
  onError,
}: ConfirmActionProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const inFlightRef = useRef(false)

  return (
    <AlertDialog open={open} onOpenChange={(v) => !pending && !inFlightRef.current && setOpen(v)}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-[420px]">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            variant={destructive ? 'destructive' : 'default'}
            onClick={async (e) => {
              e.preventDefault()
              if (pending || inFlightRef.current) return
              inFlightRef.current = true
              setPending(true)
              try {
                await onConfirm()
                setOpen(false)
              } catch (err) {
                if (onError) {
                  onError(err)
                } else {
                  toast.error(errorMessage(err, errorFallback))
                }
              } finally {
                inFlightRef.current = false
                setPending(false)
              }
            }}
          >
            {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
