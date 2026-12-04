// The device-group icon, in the same neutral tile as category icons.
import { ListChecks, Users, Wand2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function GroupIcon({ size = 'md', className }: { size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md border bg-card text-muted-foreground',
        size === 'sm' ? 'size-6' : 'size-8',
        className,
      )}
    >
      <Users className={size === 'sm' ? 'size-3.5' : 'size-4'} />
    </span>
  )
}

/** Smart groups fill themselves from rules; static ones are picked by hand. */
export function GroupTypeIcon({ type, className }: { type: 'Smart' | 'Static'; className?: string }) {
  const Icon = type === 'Smart' ? Wand2 : ListChecks
  return <Icon aria-hidden="true" className={cn('size-3.5 text-muted-foreground', className)} />
}
