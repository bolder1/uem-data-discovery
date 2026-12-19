import { PanelsTopLeft } from 'lucide-react'
import { Link, Outlet } from '@/lib/router'
import { EmptyState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { useSetting } from '@/proposed/settings/settingsContext'
import { PublishBar } from './components/PublishBar'

/** Every portal admin page, with the Publish bar in the console's footer row while there are unpublished changes. */
export function PortalLayout() {
  if (!useSetting<boolean>('enablePortal')) {
    return (
      <EmptyState
        icon={PanelsTopLeft}
        title="The self-service portal is off"
        description="Turn it on in Settings to manage the catalog, approvals and branding."
        action={<Button asChild variant="outline"><Link to="/settings/portal">Open portal settings</Link></Button>}
      />
    )
  }
  return (
    <>
      <Outlet />
      <PublishBar />
    </>
  )
}
