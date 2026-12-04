import { StatusDot } from '@/components/common'
import type { PolicyStatus } from '@/data/windowsPolicySchema'

const META: Record<PolicyStatus, { label: string; dot: string }> = {
  active: { label: 'Active', dot: 'bg-emerald-500' },
  off: { label: 'Off', dot: 'bg-slate-300' },
  notAssigned: { label: 'Not assigned', dot: 'bg-amber-500' },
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
