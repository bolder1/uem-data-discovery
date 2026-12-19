import { Outlet } from '@/lib/router'
import { PublishBar } from './components/PublishBar'

/** Every portal admin page, with the Publish bar in the console's footer row while there are unpublished changes. */
export function PortalLayout() {
  return (
    <>
      <Outlet />
      <PublishBar />
    </>
  )
}
