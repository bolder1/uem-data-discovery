import { useBlocker } from '@/lib/router'
import { DiscardDraftDialog } from '@/components/common'

const inSettings = (path: string) => path === '/p/settings' || path.startsWith('/p/settings/')

/**
 * Asks before leaving Settings with unsaved changes; leaving anyway drops them. The draft is dropped
 * on the Discard click itself: by the time the router reports 'proceeding', this page may be gone.
 */
export function LeaveGuard({ dirty, onDiscard }: { dirty: boolean; onDiscard: () => void }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !inSettings(nextLocation.pathname) && inSettings(currentLocation.pathname))
  return <DiscardDraftDialog blocker={blocker} title="Leave without saving?" onProceed={onDiscard} />
}
