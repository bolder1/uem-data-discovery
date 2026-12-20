import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'
import { WindowsPolicyProvider } from '@/store/WindowsPolicyContext'
import { ProfilesProvider } from '@/store/ProfilesContext'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
// Stores here have no server snapshot; a static render reads the client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')
import { people, SOURCE_DOT } from '@/data/people'

const { Users } = await import('./Users')

function html(url = '/people/users', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/people/users" element={<Users />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('Users — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/people/users'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/people/users', { empty: true }))).toMatchSnapshot())
  it('a person open', () => expect(currentMarkup(html(`/people/users?id=${people[0].id}`))).toMatchSnapshot())
})

describe('Users — IDP look', () => {
  const idp = (url = '/people/users', o: { empty?: boolean } = {}) => html(url, { idp: true, ...o })
  it('labels the action column for screen readers only', () => {
    expect(idp()).toMatch(/<th[^>]*><span class="sr-only">Open<\/span><\/th>/)
  })

  it('puts search and filters in the page bar, with no count line', () => {
    const h = idp()
    expect(h).toContain('data-slot="page-bar"')
    expect(h).toMatch(/<div class="relative w-60">/)
    expect(h).toContain('aria-label="Department"')
    expect(h).toContain('aria-label="Source"')
    expect(h).not.toMatch(/>\d+ users</)
  })
  it('pages at 25 rows', () => {
    const h = idp()
    expect(h.match(/aria-label="Open /g)).toHaveLength(25)
    expect(h).toContain(`1–25 of ${people.length}`)
  })
  it('keeps the page when a person is opened (the sheet is not a filter)', () => {
    // The reset key leaves ?id= out; the panel opening is not a new search.
    expect(idp(`/people/users?id=${people[0].id}`)).toContain(`1–25 of ${people.length}`)
  })
  it('flattens the table card and greys its head row', () => {
    const h = idp()
    expect(h).toMatch(/data-slot="card" class="[^"]*idp:shadow-none/)
    expect(h).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/)
  })
  it('turns the Google source dot brand and the open-incidents dot grey', () => {
    // The seed has no Google users, so the map is checked directly.
    expect(SOURCE_DOT.Google).toContain('idp:bg-brand-500')
    expect(idp()).toMatch(/bg-warning-500 idp:bg-gray-500/)
  })
  it('shows a compact empty state with one solid button on a new tenant', () => {
    const h = idp('/people/users', { empty: true })
    expect(h).toContain('No users yet')
    expect(h).toContain('py-8')
    expect(h.match(/data-variant="default"/g) ?? []).toHaveLength(1)
  })
  it('uses the shared no-match state', () => {
    const h = idp('/people/users?q=zzzz&department=Sales')
    expect(h).toContain('No users match “zzzz”')
    expect(h).toContain('>Clear search and filters</button>')
  })
})
