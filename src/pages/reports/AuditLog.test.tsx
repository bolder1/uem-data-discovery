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
import { auditLog } from '@/data/auditLog'

const { AuditLog } = await import('./AuditLog')

function html(url = '/reports/audit', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports/audit" element={<AuditLog />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('AuditLog — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/reports/audit'))).toMatchSnapshot())
  it('all time', () => expect(currentMarkup(html('/reports/audit?range=any'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/reports/audit', { empty: true }))).toMatchSnapshot())
  it('an entry open', () => expect(currentMarkup(html(`/reports/audit?id=${auditLog[0].id}`))).toMatchSnapshot())
  it('no match', () => expect(currentMarkup(html('/reports/audit?q=zzzz'))).toMatchSnapshot())
})

describe('Audit log — IDP look', () => {
  const idp = (url = '/reports/audit', o: { empty?: boolean } = {}) => html(url, { idp: true, ...o })
  it('labels the action column for screen readers only', () => {
    expect(idp()).toMatch(/<th[^>]*><span class="sr-only">Details<\/span><\/th>/)
  })

  // Radix Select renders no chosen label statically; the filters' words are checked in the browser.
  it('puts search and filters in the page bar, with no count line', () => {
    const h = idp()
    expect(h).toContain('data-slot="page-bar"')
    expect(h).toMatch(/<div class="relative w-60">/)
    for (const l of ['Who', 'Source', 'Date range']) expect(h).toContain(`aria-label="${l}"`)
    expect(h).not.toMatch(/>\d+ entries</)
  })
  it('pages at 25 rows over all time', () => {
    const h = idp('/reports/audit?range=any')
    expect(h.match(/aria-label="Open AUD-/g)).toHaveLength(25)
    expect(h).toContain(`1–25 of ${auditLog.length}`)
  })
  it('keeps the page when an entry is opened', () => {
    expect(idp(`/reports/audit?range=any&id=${auditLog[0].id}`)).toContain(`1–25 of ${auditLog.length}`)
  })
  it('flattens the table card and greys its head row', () => {
    const h = idp()
    expect(h).toMatch(/data-slot="card" class="[^"]*idp:shadow-none/)
    expect(h).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/)
  })
  it('shows a compact empty state with one solid button on a new tenant', () => {
    const h = idp('/reports/audit', { empty: true })
    expect(h).toContain('py-8')
    expect(h.match(/data-variant="default"/g) ?? []).toHaveLength(1)
  })
  it('uses the shared no-match state', () => {
    const h = idp('/reports/audit?q=zzzz&who=meera')
    expect(h).toContain('No entries match “zzzz”')
    expect(h).toContain('>Clear search and filters</button>')
  })
})
