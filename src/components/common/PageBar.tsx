// The bar under a list page's head (IDP PageBar): search and filters on the left,
// view controls and the one primary action on the right, last.
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageBar({ left, right, className }: { left?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div data-slot="page-bar" className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div className="flex flex-wrap items-center gap-3">{left}</div>
      {right && <div className="flex flex-wrap items-center gap-3">{right}</div>}
    </div>
  )
}
