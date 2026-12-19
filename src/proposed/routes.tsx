import { Navigate, type RouteObject } from 'react-router-dom'
import { ComingSoon } from './ComingSoon'
import { HomePage } from './dashboard/HomePage'
import { AppearancePage } from './appearance/AppearancePage'

/** The Proposed branch's children: the shared pages plus the Proposed-only ones. */
export function proposedRoutes(shared: RouteObject[]): RouteObject[] {
  return [
    { index: true, element: <HomePage /> },
    ...shared,
    { path: 'templates', element: <ComingSoon title="Templates" /> },
    { path: 'portal/*', element: <ComingSoon title="Self-service portal" /> },
    { path: 'automation', element: <ComingSoon title="Workflows" /> },
    { path: 'settings/*', element: <ComingSoon title="Settings" /> },
    { path: 'appearance', element: <AppearancePage /> },
    { path: '*', element: <Navigate to="/p" replace /> },
  ]
}
