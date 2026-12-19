import { Navigate } from 'react-router-dom'
import { readStoredConsole, useConsoleHref } from '@/lib/consoleVersion'

/** "/" opens the console picked last: Proposed home, or Today's Data Discovery as before. */
export function RootRedirect() {
  return <Navigate to={readStoredConsole() === 'proposed' ? '/p' : '/data-discovery'} replace />
}

/** A redirect to an absolute in-app path that stays inside the console it starts in. */
export function ConsoleNavigate({ to }: { to: string }) {
  const href = useConsoleHref()
  return <Navigate to={href(to)} replace />
}
