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
import { RUN_STATUS_DOT as STATUS_DOT } from '@/data/reports'

const { ScheduledReports } = await import('./ScheduledReports')

function html(url = '/reports/scheduled', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports/scheduled" element={<ScheduledReports />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('ScheduledReports — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/reports/scheduled'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/reports/scheduled', { empty: true }))).toMatchSnapshot())
  it('no match', () => expect(currentMarkup(html('/reports/scheduled?q=zzzz'))).toMatchSnapshot())
})

describe('Scheduled reports — IDP look', () => {
  const idp = (url = '/reports/scheduled', o: { empty?: boolean } = {}) => html(url, { idp: true, ...o })
  it('labels the action column for screen readers only', () => {
    expect(idp()).toMatch(/<th[^>]*><span class="sr-only">Actions<\/span><\/th>/)
  })
  const solid = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

  it('puts the search in the page bar, with no count line', () => {
    const h = idp()
    expect(h).toContain('data-slot="page-bar"')
    expect(h).toMatch(/<div class="relative w-60">/)
    expect(h).not.toMatch(/>\d+ schedules</)
  })
  it('uses the shared row menu', () => {
    const h = idp()
    expect(h).toContain('aria-label="Actions for Device compliance"')
    expect(h).toContain('lucide-ellipsis-vertical')
  })
  it('shows Delivered in brand, keeps Failed red', () => {
    expect(STATUS_DOT.Delivered).toContain('idp:bg-brand')
    expect(STATUS_DOT.Failed).toBe('bg-danger-500')
  })
  it('flattens the table card, greys its head row and shows the pager', () => {
    const h = idp()
    expect(h).toMatch(/data-slot="card" class="[^"]*idp:shadow-none/)
    expect(h).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/)
    expect(h).toContain('data-slot="pager"')
  })
  it('gives the status banner the IDP panel edge and keeps the new-row highlight', () => {
    const h = idp('/reports/scheduled?created=sch-1')
    expect(h).toMatch(/role="status" class="[^"]*idp:rounded-lg idp:border-border-subtle/)
    expect(h).toContain('bg-brand/5')
  })
  it('has one solid button, with schedules and with none', () => {
    expect(solid(idp())).toBe(1)
    const empty = idp('/reports/scheduled', { empty: true })
    expect(solid(empty)).toBe(1)
    expect(empty).toContain('py-8')
  })
  it('uses the shared no-match state', () => {
    const h = idp('/reports/scheduled?q=zzzz')
    expect(h).toContain('No schedules match “zzzz”')
    expect(h).toContain('>Clear search</button>')
  })
})
