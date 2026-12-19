// Today or Proposed: which admin console is drawn.
// The URL decides (anything under /p is Proposed), so a deep link always opens the right
// console. The last pick is also kept in the browser, only to choose where "/" lands.
import { useCallback } from 'react'
import { useLocation, type To } from 'react-router-dom'

export type ConsoleVersion = 'today' | 'proposed'

export const CONSOLE_KEY = 'uem.console'
export const PROPOSED_ROOT = '/p'

export function versionOfPath(pathname: string): ConsoleVersion {
  return pathname === PROPOSED_ROOT || pathname.startsWith(PROPOSED_ROOT + '/') ? 'proposed' : 'today'
}

/** An absolute in-app path, as the given console spells it. Relative and external links pass through. */
export function consoleHref(version: ConsoleVersion, path: string): string {
  if (version === 'today' || !path.startsWith('/')) return path
  if (versionOfPath(path) === 'proposed') return path
  return path === '/' ? PROPOSED_ROOT : PROPOSED_ROOT + path
}

/** A router target (string or { pathname, search, hash }), as the given console spells it. */
export function consoleTo(version: ConsoleVersion, to: To): To {
  if (typeof to === 'string') return consoleHref(version, to)
  if (!to.pathname) return to
  return { ...to, pathname: consoleHref(version, to.pathname) }
}

export function useConsoleVersion(): ConsoleVersion {
  return versionOfPath(useLocation().pathname)
}

/** `href('/devices/' + id)`: unchanged in Today, under /p in Proposed. */
export function useConsoleHref(): (path: string) => string {
  const version = useConsoleVersion()
  return useCallback((path: string) => consoleHref(version, path), [version])
}

export function readStoredConsole(): ConsoleVersion {
  try {
    return localStorage.getItem(CONSOLE_KEY) === 'proposed' ? 'proposed' : 'today'
  } catch {
    return 'today'
  }
}

export function setStoredConsole(v: ConsoleVersion): void {
  try {
    localStorage.setItem(CONSOLE_KEY, v)
  } catch {
    /* storage blocked: the pick lasts until reload */
  }
}
