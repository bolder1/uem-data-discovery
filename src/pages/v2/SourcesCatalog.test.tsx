import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false }))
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
