import { useEffect } from 'react'
import { useBlocker } from '@/lib/router'
import { DiscardDraftDialog } from '@/components/common'

const inSettings = (path: string) => path === '/p/settings' || path.startsWith('/p/settings/')

/** Asks before leaving Settings with unsaved changes; leaving anyway drops them. */
export function LeaveGuard({ dirty, onDiscard }: { dirty: boolean; onDiscard: () => void }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !inSettings(nextLocation.pathname) && inSettings(currentLocation.pathname))
  useEffect(() => {
    if (blocker.state === 'proceeding') onDiscard()
  }, [blocker.state, onDiscard])
  return <DiscardDraftDialog blocker={blocker} title="Leave without saving?" />
}
