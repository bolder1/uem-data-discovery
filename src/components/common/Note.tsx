// IDP Note: a static side note — white card, blue heading, info icon (kit.tsx Note).
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'

export function Note({ title, children, action, as: Heading = 'h3' }: {
  title: ReactNode
  children?: ReactNode
  /** One small secondary button, never the solid blue one. */
  action?: ReactNode
  as?: 'h2' | 'h3' | 'h4'
}) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm leading-relaxed text-text-secondary">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <Heading className="text-sm font-semibold text-primary">{title}</Heading>
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
