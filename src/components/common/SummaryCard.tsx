import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'

export function SummaryCard({
  label,
  value,
  icon: Icon,
  hint,
  iconClass = 'bg-brand-50 text-brand-600',
  className,
}: {
  label: string
  value: string | number
  icon: LucideIcon
  hint?: string
  iconClass?: string
  className?: string
}) {
  return (
    <Card className={cn('p-5 idp:gap-0 idp:rounded-xl idp:border-border idp:shadow-none', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground idp:font-normal idp:text-text-tertiary">{label}</p>
          <p className="text-2xl font-semibold tracking-tight text-foreground idp:text-[28px] idp:leading-tight idp:tabular-nums">
            {value}
          </p>
          {hint && <p className="text-xs text-muted-foreground idp:text-[13px] idp:text-text-tertiary">{hint}</p>}
        </div>
        <div
          className={cn(
            'flex size-10 items-center justify-center rounded-lg idp:hidden',
            iconClass,
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>
    </Card>
  )
}
