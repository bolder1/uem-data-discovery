/* -----------------------------------------------------------------------------
   Two roles, chosen at sign-in (owner, 21 Dec 2026), copied from the IdP prototype's lines.ts.

     designer   the owner's view: the whole prototype, locked behind a passphrase
     developer  only first-time onboarding, Welcome through enrollment

   The email decides the role. The role is read once, at load, so everything that reads it can treat it as a
   constant; signing in, switching and signing out all reload.

   This is a prototype lock, not security: one public bundle carries every page, and the log lives in this browser.
   -------------------------------------------------------------------------- */

export type Role = 'designer' | 'developer'

export const ROLE_NAMES: Record<Role, string> = { designer: 'Designer', developer: 'Developer' }

const ROLE_KEY = 'uem-role'
const EMAIL_KEY = 'uem-role-email'
const LOG_KEY = 'uem-role-log'

/** Seed sign-ins. Only the Designer has a passphrase. */
export const SEED_EMAILS: Record<string, Role> = {
  'design@prototype.test': 'designer',
  'dev@prototype.test': 'developer',
}

/** Which role an email signs in to, or null when it is refused. The email arrives as typed. */
export function roleForEmail(email: string): Role | null {
  return SEED_EMAILS[email.trim().toLowerCase()] ?? null
}

/** The views a sign-in may open, its own first. A developer has no switch. */
export function rolesFor(home: Role): Role[] {
  return home === 'designer' ? ['designer', 'developer'] : ['developer']
}

/** Whether opening `to` asks for the passphrase: Designer does, unless a designer signed in. */
export function needsLock(home: Role | null, to: Role): boolean {
  return to === 'designer' && home !== 'designer'
}

/** The view a load opens: the stored one when this sign-in may open it, otherwise its own. */
export function resolveRole(home: Role | null, stored: Role | null): Role | null {
  if (!home) return null
  return stored && rolesFor(home).includes(stored) ? stored : home
}

/* ---- What a developer may open ---------------------------------------------------------------------------------- */

/** Welcome through enrollment (owner, 21 Dec 2026). */
export const DEV_PATHS: readonly string[] = [
  '/welcome', '/welcome/setup', '/signed-out', '/getting-started', '/devices', '/devices/enroll',
]

const DEV_HOME = '/getting-started'
const SIGN_IN = '/sign-in'

/** Router paths match regardless of case, and a trailing slash still matches, so this check does the same. */
function normalise(pathname: string): string {
  const lower = pathname.toLowerCase()
  return lower.length > 1 && lower.endsWith('/') ? lower.slice(0, -1) : lower
}

export function isDevPath(pathname: string): boolean {
  return DEV_PATHS.includes(normalise(pathname))
}

/** Where a page load should go instead, or null to show it. */
export function gateRedirect(role: Role | null, pathname: string): string | null {
  const path = normalise(pathname)
  if (path === SIGN_IN) return role ? (role === 'developer' ? DEV_HOME : '/') : null
  if (!role) return SIGN_IN
  if (role === 'developer' && !isDevPath(path)) return DEV_HOME
  return null
}

/* ---- Storage --------------------------------------------------------------------------------------------------- */

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** False when storage refused the write (blocked for this site): the caller must not reload into a lost sign-in. */
function write(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

const isRole = (v: string | null): v is Role => v === 'designer' || v === 'developer'

/** The email this load signed in with. */
export const ROLE_EMAIL: string = read(EMAIL_KEY) ?? ''

/** Who signed in: the role the email decides. */
export const HOME_ROLE: Role | null = ROLE_EMAIL ? roleForEmail(ROLE_EMAIL) : null

/** The view open for this load, or null on the sign-in screen. */
export const ROLE: Role | null = resolveRole(HOME_ROLE, (() => { const s = read(ROLE_KEY); return isRole(s) ? s : null })())

/** Signs in and reloads. Returns false, without reloading, when the browser blocks storage. */
export function signIn(email: string, role: Role): boolean {
  if (!(write(EMAIL_KEY, email.trim().toLowerCase()) && write(ROLE_KEY, role))) return false
  location.reload()
  return true
}

export function switchRole(role: Role) {
  if (write(ROLE_KEY, role)) location.reload()
}

export function signOut() {
  write(ROLE_KEY, null)
  write(EMAIL_KEY, null)
  location.reload()
}

/* ---- The Designer lock -------------------------------------------------------------------------------------------
   The same plain passphrase as the IdP prototype's Design line (owner, 21 Dec 2026). The repo is public, so anyone
   reading it can find this: it keeps the Designer view out of casual sight, nothing more. Exact match. */

const DESIGNER_PASSPHRASE = 'Forgotpass@1'

export function passphraseMatches(phrase: string): boolean {
  return phrase === DESIGNER_PASSPHRASE
}

/* ---- The access log ---------------------------------------------------------------------------------------------- */

export type Attempt = { at: number; email: string; passed: boolean }

export function readLog(): Attempt[] {
  try {
    const raw = JSON.parse(read(LOG_KEY) ?? '[]')
    return Array.isArray(raw) ? (raw as Attempt[]) : []
  } catch {
    return []
  }
}

export function logAttempt(a: Omit<Attempt, 'at'>) {
  write(LOG_KEY, JSON.stringify([{ ...a, at: Date.now() }, ...readLog()].slice(0, 200)))
}
