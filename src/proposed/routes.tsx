import { Navigate, type RouteObject } from 'react-router-dom'
import { TemplatesPage } from '@/proposed/templates/TemplatesPage'
import { SettingsPage } from '@/proposed/settings/SettingsPage'
import { AutomationPage } from '@/proposed/automation/AutomationPage'
import { ProposedHome } from './dashboard/ProposedHome'
import { PortalLayout } from './portal/PortalLayout'
import { Overview } from './portal/pages/Overview'
import { RequestDetail, Requests } from './portal/pages/Requests'
import { Devices } from './portal/pages/Devices'
import { Sections } from './portal/pages/Sections'
import { Branding } from './portal/pages/Branding'
import { Catalog } from './portal/pages/Catalog'
import { RequestForm } from './portal/pages/RequestForm'
import { Bookmarks } from './portal/pages/Bookmarks'
import { AppearancePage } from './appearance/AppearancePage'

/** The Proposed branch's children: the shared pages plus the Proposed-only ones. */
export function proposedRoutes(shared: RouteObject[]): RouteObject[] {
  return [
    { index: true, element: <ProposedHome /> },
    ...shared,
    { path: 'templates', element: <TemplatesPage /> },
    {
      path: 'portal',
      element: <PortalLayout />,
      children: [
        { index: true, element: <Overview /> },
        { path: 'approvals', element: <Requests /> },
        { path: 'approvals/:id', element: <RequestDetail /> },
        { path: 'devices', element: <Devices /> },
        { path: 'sections', element: <Sections /> },
        { path: 'branding', element: <Branding /> },
        { path: 'catalog', element: <Catalog /> },
        { path: 'form', element: <RequestForm /> },
        { path: 'bookmarks', element: <Bookmarks /> },
      ],
    },
    { path: 'automation', element: <AutomationPage /> },
    { path: 'settings/:section?', element: <SettingsPage /> },
    { path: 'appearance', element: <AppearancePage /> },
    { path: '*', element: <Navigate to="/p" replace /> },
  ]
}
