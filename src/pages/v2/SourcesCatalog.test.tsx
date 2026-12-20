import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false, noConnections: false }))
// The store seeds from '@/data' when it mounts; a getter lets one test start with no connections.
vi.mock('@/data', async (orig) => {
  const m = await orig<typeof import('@/data')>()
  const out: Record<string, unknown> = { ...m }
  Object.defineProperty(out, 'seedConfigurations', { get: () => (env.noConnections ? [] : m.seedConfigurations), enumerable: true })
  return out
})
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { SourcesCatalog, ConnectionsView, CatalogView } = await import('./SourcesCatalog')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const NO_FILTERS = { query: '', category: 'all', status: 'all', sort: 'default' }
const wrap = (el: React.ReactElement, url = '/data-discovery/sources') =>
  renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DataDiscoveryProvider><TooltipProvider>{el}</TooltipProvider></DataDiscoveryProvider></MemoryRouter>)
function html(url = '/data-discovery/sources', { idp = false } = {}) {
  env.idp = idp
  return wrap(<SourcesCatalog />, url)
}
function view(which: 'catalog' | 'connections', filters = NO_FILTERS, { idp = false } = {}) {
  env.idp = idp
  return wrap(which === 'catalog'
    ? <CatalogView filters={filters} reset={() => {}} filtersActive={filters.query !== ''} />
    : <ConnectionsView filters={filters} />)
}

describe('Sources — Current look is pinned', () => {
  it('catalog', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('catalog, Database category', () => expect(currentMarkup(html('/data-discovery/sources?category=Database'))).toMatchSnapshot())
  it('connections view', () => expect(currentMarkup(view('connections'))).toMatchSnapshot())
  it('catalog, no match', () => expect(currentMarkup(view('catalog', { ...NO_FILTERS, query: 'zzzz' }))).toMatchSnapshot())
  it('connections, no match', () => expect(currentMarkup(view('connections', { ...NO_FILTERS, query: 'zzzz' }))).toMatchSnapshot())
})

const CARD_IDP = 'idp:shadow-none idp:hover:translate-y-0 idp:hover:shadow-none idp:hover:border-foreground/20 idp:focus-visible:translate-y-0 idp:focus-visible:shadow-none'

describe('Sources — IDP look', () => {
  const h = html('/data-discovery/sources', { idp: true })
  const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('grid gap-4'))
  it('puts search, Category tabs, Status and Sort in a PageBar', () => {
    expect(h).toContain('data-slot="page-bar"')
    expect(bar).toMatch(/<div class="relative w-60">/)
    expect(bar).toContain('placeholder="Search data sources…"')
    for (const label of ['All', 'Cloud Storage', 'Database', 'SaaS', 'Endpoint']) expect(bar).toMatch(new RegExp(`aria-pressed="(true|false)"[^>]*>${label}</button>`))
    expect(bar).toContain('aria-label="Status"')
    expect(bar).toContain('lucide-arrow-up-down')
  })
  it('opens on the category a Data overview shortcut names', () =>
    expect(html('/data-discovery/sources?category=Database', { idp: true })).toMatch(/aria-pressed="true"[^>]*>Database<\/button>/))
  it('drops the "Showing" line', () => expect(h).not.toMatch(/Showing \d+ of \d+ sources/))
  it('draws the source cards flat, with the IDP focus ring', () => {
    const cards = h.match(/<(?:a|div) [^>]*class="[^"]*cursor-pointer[^"]*"[^>]*>/g) ?? []
    expect(cards.length).toBeGreaterThan(5)
    for (const c of cards) {
      for (const cls of CARD_IDP.split(' ')) expect(c).toContain(cls)
      expect(c).toContain('idp:focus-visible:ring-4 idp:focus-visible:ring-focus-halo')
    }
    const glows = h.match(/<div aria-hidden="true" class="[^"]*bg-gradient-to-[^"]*"/g) ?? []
    expect(glows.length).toBeGreaterThan(5)
    for (const g of glows) expect(g).toContain('idp:hidden')
  })
  it('marks connected in brand and coming soon in grey', () => {
    expect(h).toMatch(/text-success-600 idp:text-foreground"><span class="[^"]*bg-success-500 idp:bg-brand"/)
    expect(h).toMatch(/bg-warning-400 idp:bg-gray-400"><\/span>Coming soon/)
    expect(h).toMatch(/<span data-slot="pill" class="[^"]*idp:rounded-md idp:border-transparent[^"]*idp:bg-muted idp:text-muted-foreground[^"]*">Soon<\/span>/)
  })
  it('has no solid button', () => expect(h).not.toContain('data-variant="default"'))
  it('shows the Connections table flat under a grey header', () => {
    const c = view('connections', NO_FILTERS, { idp: true })
    expect(c.match(/<div data-slot="card"[^>]*>/)?.[0]).toContain('idp:shadow-none')
    expect(c.match(/<thead[^>]*><tr[^>]*>/)?.[0]).toContain('idp:bg-muted idp:hover:bg-muted')
    expect(c).not.toMatch(/>\d+ connections?</)
  })
  it('uses the shared no-match state in both views', () => {
    const q = { ...NO_FILTERS, query: 'zzzz' }
    const cat = view('catalog', q, { idp: true })
    expect(cat).toContain('No sources match “zzzz”')
    expect(cat).not.toContain('No data sources match these filters.')
    expect(view('connections', q, { idp: true })).toContain('No connections match “zzzz”')
  })
})

describe('Sources — IDP no-match edge cases', () => {
  it('says nothing is connected yet, with no dead Clear button, when there are no connections', () => {
    env.noConnections = true
    try {
      const c = view('connections', NO_FILTERS, { idp: true })
      expect(c).toContain('No sources connected yet')
      expect(c).not.toContain('match')
      expect(c).not.toMatch(/>Clear (filters|search)/)
    } finally {
      env.noConnections = false
    }
  })
  it('ignores the catalog-only Status filter when offering to clear on Connections', () => {
    const c = view('connections', { ...NO_FILTERS, query: 'zzzz', status: 'connected' }, { idp: true })
    expect(c).toMatch(/>Clear search<\/button>/)
  })
})
