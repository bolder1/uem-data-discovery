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

const { UserGroups } = await import('./UserGroups')

function html(url = '/people/groups', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/people/groups" element={<UserGroups />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('UserGroups — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/people/groups'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/people/groups', { empty: true }))).toMatchSnapshot())
  it('no match', () => expect(currentMarkup(html('/people/groups?q=zzzz'))).toMatchSnapshot())
})

describe('User groups — IDP look', () => {
  const idp = (url = '/people/groups', o: { empty?: boolean } = {}) => html(url, { idp: true, ...o })
  it('labels the action column for screen readers only', () => {
    expect(idp()).toMatch(/<th[^>]*><span class="sr-only">Open<\/span><\/th>/)
  })

  it('puts the search in the page bar, with no count line', () => {
    const h = idp()
    expect(h).toContain('data-slot="page-bar"')
    expect(h).toMatch(/<div class="relative w-60">/)
    expect(h).not.toMatch(/>\d+ groups</)
  })
  it('flattens the table card, greys its head row and shows the pager', () => {
    const h = idp()
    expect(h).toMatch(/data-slot="card" class="[^"]*idp:shadow-none/)
    expect(h).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/)
    expect(h).toContain('data-slot="pager"')
  })
  it('shows a compact empty state with one solid button on a new tenant', () => {
    const h = idp('/people/groups', { empty: true })
    expect(h).toContain('py-8')
    expect(h.match(/data-variant="default"/g) ?? []).toHaveLength(1)
  })
  it('uses the shared no-match state', () => {
    const h = idp('/people/groups?q=zzzz')
    expect(h).toContain('No groups match “zzzz”')
    expect(h).toContain('>Clear search</button>')
  })
})
