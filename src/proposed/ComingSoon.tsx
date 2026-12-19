import type { LucideIcon } from 'lucide-react'
import { Hourglass } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'

/** A page that is part of the Proposed console but not built yet. Says so plainly. */
export function ComingSoon({ title, body, icon = Hourglass }: { title: string; body?: string; icon?: LucideIcon }) {
  return (
    <div className="space-y-8">
      <PageHeader title={title} />
      <EmptyState icon={icon} title="Coming soon" description={body ?? `${title} is planned for the Proposed console.`} />
    </div>
  )
}
