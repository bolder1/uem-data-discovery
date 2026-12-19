// IDP Callout: a tinted message in the flow of a form (kit.tsx Callout). Notice (amber) is the warning tone.
import type { ReactNode } from 'react'
import { CircleCheck, Info, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type CalloutTone = 'info' | 'notice' | 'negative' | 'positive' | 'neutral'

const TONES: Record<CalloutTone, { box: string; icon: string; Icon: LucideIcon }> = {
  info: { box: 'bg-primary/5 text-foreground', icon: 'text-primary', Icon: Info },
  notice: { box: 'bg-warning-50 text-warning-900', icon: 'text-warning-700', Icon: TriangleAlert },
  negative: { box: 'bg-danger-50 text-danger-900', icon: 'text-danger-700', Icon: OctagonAlert },
  positive: { box: 'bg-success-50 text-success-900', icon: 'text-success-700', Icon: CircleCheck },
  neutral: { box: 'bg-muted text-foreground', icon: 'text-muted-foreground', Icon: Info },
}

export function Callout({ tone = 'info', title, children, className }: {
  tone?: CalloutTone
  title?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const t = TONES[tone]
  return (
    <div className={cn('flex items-start gap-3 rounded-md px-3.5 py-2.5 text-sm leading-relaxed', t.box, className)}>
      <t.Icon className={cn('mt-0.5 size-4 shrink-0', t.icon)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <strong className="mb-0.5 block font-semibold">{title}</strong>}
        {children}
      </div>
    </div>
  )
}
