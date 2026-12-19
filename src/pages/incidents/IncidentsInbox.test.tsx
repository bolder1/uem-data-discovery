import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { sheetContentClass } from '@/components/ui/sheet-classes'
import { seedIncidents } from '@/data/incidents'
import { INCIDENT_PANEL_CLASS } from '@/lib/incidentInbox'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { IncidentsInbox } = await import('./IncidentsInbox')
function html(url = '/incidents', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><IncidentsInbox /></MemoryRouter>)
}

describe('Incidents inbox — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/incidents?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/incidents', { empty: true }))).toMatchSnapshot())
})

const OPEN_COUNT = seedIncidents.filter((i) => i.status !== 'Resolved').length

describe('Incidents inbox — IDP look', () => {
  it('has a PageBar with status tabs, Open pressed by default', () => {
    const h = html('/incidents', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'))
    expect(bar).toContain('role="group" aria-label="Status"')
    expect(bar).toMatch(/aria-pressed="true"[^>]*>Open</)
    expect(bar).toContain('aria-label="Source"')
    expect(bar).toContain('aria-label="Severity"')
  })
  it('fits its search placeholder in the 240px field', () =>
    expect(html('/incidents', { idp: true })).toMatch(/placeholder="Search incidents" aria-label="Search incidents"/))
  it('follows ?status= into the tabs', () =>
    expect(html('/incidents?status=Resolved', { idp: true })).toMatch(/aria-pressed="true"[^>]*>Resolved</))
  it('gives every row a checkbox and a row menu, and has no arrow column', () => {
    const h = html('/incidents', { idp: true })
    expect(h).toContain('aria-label="Select all incidents on this page"')
    expect(h.match(/aria-label="Select INC-[^"]+"/g)).toHaveLength(OPEN_COUNT)
    expect(h.match(/aria-label="Actions for INC-[^"]+"/g)).toHaveLength(OPEN_COUNT)
    expect(h).not.toContain('lucide-arrow-right')
  })
  it('shows status as a dotless pill', () => {
    const h = html('/incidents', { idp: true })
    expect(h).toMatch(/data-slot="pill"[^>]*class="[^"]*idp:rounded-md[^"]*"[^>]*>New</)
  })
  it('pages the list', () => expect(html('/incidents', { idp: true })).toContain(`1–${OPEN_COUNT} of ${OPEN_COUNT}`))
  it('says what narrowed an empty search', () => {
    const h = html('/incidents?q=zzz', { idp: true })
    expect(h).toContain('No incidents match “zzz”')
    expect(h).toContain('Clear search')
  })
  it('a new tenant gets a compact empty state with no PageBar', () => {
    const h = html('/incidents', { idp: true, empty: true })
    expect(h).toContain('No incidents yet')
    expect(h).not.toContain('data-slot="page-bar"')
    expect(h).toContain('py-8')
  })
  it('the panel widens to the IDP sheet width only under IDP', () => {
    const cls = sheetContentClass('right', INCIDENT_PANEL_CLASS).split(' ')
    expect(cls).toContain('sm:max-w-lg')
    expect(cls).toContain('idp:sm:max-w-(--sheet-w)')
  })
  it('leaves the Current markup alone', () => {
    const before = currentMarkup(html())
    html('/incidents', { idp: true })
    expect(currentMarkup(html())).toBe(before)
  })
})
