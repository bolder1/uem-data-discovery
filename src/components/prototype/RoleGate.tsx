// Every route passes through here: no role means the sign-in screen, and a Developer stays inside onboarding.
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { gateRedirect, ROLE } from '@/lib/roles'

export function RoleGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const to = gateRedirect(ROLE, pathname)
  return to ? <Navigate to={to} replace /> : <>{children}</>
}
