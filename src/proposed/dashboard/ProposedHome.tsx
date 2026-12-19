// Home with what it reads from the rest of the Proposed console: the portal's approvals and demand.
import { useMemo } from 'react'
import { useStore } from '@/proposed/portal/lib/store'
import { mostRequested, pendingApprovalCount } from '@/proposed/portal/lib/state'
import { HomePage } from './HomePage'

export function ProposedHome() {
  const { requests } = useStore()
  const portal = useMemo(
    () => ({
      enabled: true,
      pendingApprovals: pendingApprovalCount({ requests }),
      mostRequested: mostRequested({ requests }),
    }),
    [requests],
  )
  return <HomePage portal={portal} />
}
