// Inside UEM the portal admin pages run as the console's signed-in admin; the portal's own
// sign-in and roles stay with the end-user portal.
const ADMIN = { name: 'Gautam', role: 'admin' as const }

export function useAuth() {
  return { user: ADMIN }
}
