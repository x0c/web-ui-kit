import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../primitives/dialog'
import { LoadingButton } from './loading-button'
import { Notice } from './notice'

export interface FormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  error?: string | null
  pending?: boolean
  submitLabel?: string
  cancelLabel?: string
  closeLabel?: string
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>
  maxWidthClassName?: string
  children: ReactNode
}

/** Standardized modal form for focused creation and edit flows with synchronous double-submit protection. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  error,
  pending = false,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  closeLabel,
  onSubmit,
  maxWidthClassName = 'sm:max-w-[520px]',
  children,
}: FormDialogProps) {
  const inFlightRef = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const isPending = pending || submitting

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && !inFlightRef.current && onOpenChange(next)}>
      <DialogContent closeLabel={closeLabel} className={cn(maxWidthClassName)}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (isPending || inFlightRef.current) return
            inFlightRef.current = true
            setSubmitting(true)
            void Promise.resolve()
              .then(() => onSubmit(e))
              .finally(() => {
                inFlightRef.current = false
                setSubmitting(false)
              })
          }}
          className="grid gap-4 [&>*]:min-w-0"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className={description ? undefined : 'sr-only'}>
              {description ?? (typeof title === 'string' ? title : 'Form dialog')}
            </DialogDescription>
          </DialogHeader>

          {error && <Notice tone="error">{error}</Notice>}

          <div className="grid gap-4 [&>*]:min-w-0">{children}</div>

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              {cancelLabel}
            </Button>
            <LoadingButton type="submit" pending={isPending}>
              {submitLabel}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
