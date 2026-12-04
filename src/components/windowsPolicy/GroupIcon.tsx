// A recognisable icon per device group, in the same neutral tile as category icons.
import { Briefcase, FlaskConical, House, Laptop, Smartphone, Tablet, Users, Wand2, ListChecks, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const BY_GROUP: Record<string, LucideIcon> = {
  'dg-eng-macs': Laptop,
  'dg-sales-iphones': Smartphone,
  'dg-kiosks': Tablet,
  'dg-remote': House,
  'dg-pilot': FlaskConical,
  'dg-leaders': Briefcase,
}

export function GroupIcon({ id, size = 'md', className }: { id: string; size?: 'sm' | 'md'; className?: string }) {
  const Icon = BY_GROUP[id] ?? Users
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md border bg-card text-muted-foreground',
        size === 'sm' ? 'size-6' : 'size-8',
        className,
      )}
    >
      <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} />
    </span>
  )
}

/** Smart groups fill themselves from rules; static ones are picked by hand. */
export function GroupTypeIcon({ type, className }: { type: 'Smart' | 'Static'; className?: string }) {
  const Icon = type === 'Smart' ? Wand2 : ListChecks
  return <Icon aria-hidden="true" className={cn('size-3.5 text-muted-foreground', className)} />
}
