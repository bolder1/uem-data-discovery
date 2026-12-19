import * as React from 'react'
import { XIcon } from 'lucide-react'
import { Dialog as SheetPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Right-side panel for longer forms (more than a couple of inputs). Quick one- or two-input
 * decisions stay in a centred dialog; anything with sections, previews or lists lives here.
 * Layout: fixed header, scrolling body, fixed footer so the primary action is always in reach.
 */
export function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

export function SheetContent({ className, children, width = 520, ...props }: React.ComponentProps<typeof SheetPrimitive.Content> & { width?: number }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        style={{ width: `min(${width}px, 100vw)` }}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex flex-col bg-white shadow-2xl outline-none ring-1 ring-black/5 duration-300 ease-out',
          'data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=closed]:duration-200',
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

export function SheetHeader({ icon, title, description, aside }: { icon?: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-start gap-3 border-b border-slate-200 px-6 py-5">
      {icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 [&_svg]:size-5">{icon}</span>}
      <div className="min-w-0 flex-1">
        <SheetPrimitive.Title className="flex items-center gap-2 text-base font-semibold text-slate-900">{title}{aside}</SheetPrimitive.Title>
        {description ? <SheetPrimitive.Description className="mt-0.5 text-sm text-slate-500">{description}</SheetPrimitive.Description> : <SheetPrimitive.Description className="sr-only">Form</SheetPrimitive.Description>}
      </div>
      <SheetPrimitive.Close className="-mr-1.5 -mt-1 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
        <XIcon className="size-4" />
      </SheetPrimitive.Close>
    </div>
  )
}

export function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-6', className)} {...props} />
}

export function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-4', className)} {...props} />
}

/** A titled group of fields inside a sheet body. */
export function SheetSection({ title, description, aside, children }: { title: string; description?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">{title}{aside}</h3>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}
