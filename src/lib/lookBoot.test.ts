/// <reference types="node" />
// The IDP look must be on <html> before first paint (no flash of the Current look on refresh),
// and every container that draws the rail must paint the rail's own background.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

/** Runs index.html's look-boot script against a fake storage and root. */
function boot(stored: Record<string, string> | 'throws') {
  const html = read('../../index.html')
  const src = html.match(/<script id="look-boot">([\s\S]*?)<\/script>/)?.[1]
  if (!src) throw new Error('index.html has no <script id="look-boot">')
  const attrs = new Map<string, string>()
  const localStorage = {
    getItem: (k: string) => {
      if (stored === 'throws') throw new Error('blocked')
      return stored[k] ?? null
    },
  }
  const document = { documentElement: { setAttribute: (k: string, v: string) => { attrs.set(k, v) } } }
  new Function('localStorage', 'document', src)(localStorage, document)
  return attrs.get('data-look')
}

describe('look boot script (before React mounts)', () => {
  it('applies IDP with the Proposed nav, and when no nav is stored (Proposed is the default)', () => {
    expect(boot({ 'uem-look': 'idp', 'uem-nav-design': 'proposed' })).toBe('idp')
    expect(boot({ 'uem-look': 'idp' })).toBe('idp')
  })
  it('leaves Current alone: Current look, Current nav, nothing stored, or storage blocked', () => {
    expect(boot({ 'uem-look': 'current' })).toBeUndefined()
    expect(boot({ 'uem-look': 'idp', 'uem-nav-design': 'current' })).toBeUndefined()
    expect(boot({})).toBeUndefined()
    expect(boot('throws')).toBeUndefined()
  })
})

describe('rail background', () => {
  it('paints the mobile nav drawer with the rail colour, like the desktop rail', () => {
    const shell = read('../components/layout/AppShell.tsx')
    expect(shell).toMatch(/<SheetContent side="left" className="[^"]*\bbg-sidebar\b/)
  })
})
