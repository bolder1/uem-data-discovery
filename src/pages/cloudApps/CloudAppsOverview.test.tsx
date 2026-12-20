import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
// The decisions store has no server snapshot; a static render reads its client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

const { CloudAppsOverview } = await import('./CloudAppsOverview')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/cloud-apps', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><CloudAppsOverview /></MemoryRouter>)
}

describe('Cloud apps — Current look is pinned', () => {
  it('sample tenant, all apps', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/cloud-apps', { empty: true }))).toMatchSnapshot())
  it('blocked apps', () => expect(currentMarkup(html('/cloud-apps?decision=Blocked'))).toMatchSnapshot())
})

/** The opening tag of every element whose class list has `cls` as a whole word. */
const withClass = (h: string, cls: string) => h.match(new RegExp(`<[a-z]+ [^>]*class="(?:[^"]* )?${cls.replace(/[/[\]]/g, '\\$&')}(?: [^"]*)?"[^>]*>`, 'g')) ?? []

describe('Cloud apps — IDP look', () => {
  const h = html('/cloud-apps', { idp: true })
  it('puts search, decision tabs without counts and Category in a PageBar', () => {
    const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
    expect(bar).toMatch(/<div class="relative w-60">/)
    expect(bar).toMatch(/placeholder="Search apps" aria-label="Search apps"/)
    for (const label of ['All', 'Not reviewed', 'Sanctioned', 'Blocked']) expect(bar).toMatch(new RegExp(`aria-pressed="(true|false)"[^>]*>${label}</button>`))
    expect(bar).toContain('aria-label="Category"')
    expect(h).not.toContain('role="tablist"')
  })
  it('turns High, Medium and Low grey and keeps Critical red', () => {
    for (const [base, idp] of [['bg-severity-high', 'idp:bg-gray-500'], ['bg-warning-400', 'idp:bg-gray-400'], ['bg-success-500', 'idp:bg-']]) {
      for (const tag of withClass(h, base)) expect(tag).toContain(idp)
    }
    for (const tag of withClass(h, 'bg-danger-600')) expect(tag.includes('idp:bg-foreground') || /Critical|class="[^"]*bg-danger-600"/.test(tag)).toBe(true)
  })
  it('marks Sanctioned and Connected in brand and Blocked in the text colour', () => {
    expect(h).toMatch(/bg-success-500 idp:bg-brand"[^>]*><\/span>Sanctioned/)
    expect(h).toMatch(/bg-success-500 idp:bg-brand"[^>]*><\/span>Connected/)
    expect(html('/cloud-apps?decision=Blocked', { idp: true })).toMatch(/bg-danger-600 idp:bg-foreground"[^>]*><\/span>Blocked/)
  })
  it('uses the shared row menu with an action head for screen readers only', () => {
    expect(h).toContain('<span class="sr-only">Actions</span>')
    expect(h).toMatch(/aria-label="Decide on [^"]+"[^>]*>.*?lucide-ellipsis-vertical/)
    expect(h).not.toContain('lucide-ellipsis"')
  })
  it('pages under the card with the shared pager', () => expect(h).toContain('data-slot="pager"'))
  it('shows the shared no-match state when a search finds nothing', () => {
    const none = html('/cloud-apps?q=zzzz', { idp: true })
    expect(none).toMatch(/No apps match/)
    expect(none).not.toContain('Try another search or category.')
  })
  it('has no solid button', () => expect(h).not.toContain('data-variant="default"'))
})
