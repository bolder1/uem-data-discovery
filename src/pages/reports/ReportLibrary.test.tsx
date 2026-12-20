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

const { ReportLibrary } = await import('./ReportLibrary')

function html(url = '/reports', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports" element={<ReportLibrary />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('ReportLibrary — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/reports'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/reports', { empty: true }))).toMatchSnapshot())
  it('no match', () => expect(currentMarkup(html('/reports?q=zzzz'))).toMatchSnapshot())
})

describe('Report library — IDP look', () => {
  const idp = (url = '/reports') => html(url, { idp: true })

  it('puts the search in the page bar and keeps both links in the head', () => {
    const h = idp()
    expect(h).toContain('data-slot="page-bar"')
    expect(h).toMatch(/<div class="relative w-60">/)
    expect(h).toContain('>Audit log</a>')
    expect(h).not.toContain('data-variant="default"')
  })
  it('flattens the report cards with a neutral icon tile', () => {
    const h = idp()
    expect(h.match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(12)
    expect(h).toMatch(/bg-brand\/10 text-brand idp:bg-muted idp:text-foreground/)
    expect(h).toMatch(/border-t pt-4[^"]*idp:border-border-subtle/)
  })
  it('uses the shared no-match state', () => {
    const h = idp('/reports?q=zzzz')
    expect(h).toContain('No reports match “zzzz”')
    expect(h).toContain('>Clear search</button>')
  })
})
