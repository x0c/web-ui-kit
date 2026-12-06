import type { ReactNode } from 'react'
import { cn } from '../lib/utils'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../primitives/sheet'
import { Skeleton } from '../primitives/skeleton'
import { Notice } from './notice'

export interface DetailSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  loading?: boolean
  error?: ReactNode
  footer?: ReactNode
  side?: 'right' | 'left'
  closeLabel?: string
  maxWidthClassName?: string
  children: ReactNode
}

/** Standardized slide-over detail drawer for table row inspection with loading and error states. */
export function DetailSheet({
  open,
  onOpenChange,
  title,
  description,
  loading = false,
  error,
  footer,
  side = 'right',
  closeLabel = 'Close',
  maxWidthClassName = 'sm:max-w-xl',
  children,
}: DetailSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side} closeLabel={closeLabel} className={cn(maxWidthClassName)}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className={description ? undefined : 'sr-only'}>
            {description ?? (typeof title === 'string' ? title : 'Detail panel')}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-5">
          {error && <Notice tone="error">{error}</Notice>}
          {loading ? (
            <div aria-busy="true" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : (
            children
          )}
        </SheetBody>
        {footer && <SheetFooter>{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}
