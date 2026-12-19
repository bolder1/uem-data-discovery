// Home with what it reads from the rest of the Proposed console: the portal's approvals and
// demand, and the stale-device threshold from Settings.
import { useMemo } from 'react'
import { useStore } from '@/proposed/portal/lib/store'
import { mostRequested, pendingApprovalCount } from '@/proposed/portal/lib/state'
import { useSetting } from '@/proposed/settings/settingsContext'
import { HomePage } from './HomePage'

export function ProposedHome() {
  const { requests } = useStore()
  const enabled = useSetting<boolean>('enablePortal')
  const staleDays = useSetting<number>('staleDays')
  const portal = useMemo(
    () => ({
      enabled,
      pendingApprovals: pendingApprovalCount({ requests }),
      mostRequested: mostRequested({ requests }),
    }),
    [enabled, requests],
  )
  return <HomePage portal={portal} staleDays={staleDays} />
}
