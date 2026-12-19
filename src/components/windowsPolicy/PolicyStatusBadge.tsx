import { StatusDot } from '@/components/common'
import type { PolicyStatus } from '@/data/windowsPolicySchema'

const META: Record<PolicyStatus, { label: string; dot: string }> = {
  active: { label: 'Active', dot: 'bg-success-500' },
  off: { label: 'Off', dot: 'bg-gray-300' },
  notAssigned: { label: 'Not assigned', dot: 'bg-warning-500' },
}

/** Policy status as dot + label (DESIGN.md: never colour alone). */
export function PolicyStatusBadge({ status }: { status: PolicyStatus }) {
  const m = META[status]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
      <StatusDot className={m.dot} />
      {m.label}
    </span>
  )
}
