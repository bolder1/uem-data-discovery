import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { Quarantine } = await import('./Quarantine')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><Quarantine /></MemoryRouter>)
}

describe('Quarantine — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/', { empty: true }))).toMatchSnapshot())
})

describe('Quarantine — IDP look', () => {
  it('puts search, Type and Policy in a PageBar', () => {
    const h = html('/', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'))
    expect(h).toContain('data-slot="page-bar"')
    for (const l of ['Search quarantine', 'aria-label="Type"', 'aria-label="Policy"']) expect(bar).toContain(l)
  })
  it('fits its search placeholder and keeps the action header for screen readers only', () => {
    const h = html('/', { idp: true })
    expect(h).toMatch(/placeholder="Search quarantine" aria-label="Search quarantine"/)
    expect(h).toMatch(/<th[^>]*text-center[^>]*><span class="sr-only">Actions<\/span><\/th>/)
  })
  it('uses the shared row menu and pages the list', () => {
    const h = html('/', { idp: true })
    const menus = h.match(/aria-label="Actions for [^"]+"/g) ?? []
    expect(menus.length).toBeGreaterThan(0)
    expect(h).toContain('lucide-ellipsis-vertical')
    expect(h).not.toMatch(/lucide-ellipsis(?!-vertical)/) // the old horizontal ⋯ trigger
    expect(h).toMatch(new RegExp(`1–${menus.length} of ${menus.length}`))
  })
  it('names the search that found nothing', () => {
    const h = html('/?q=zzz', { idp: true })
    expect(h).toContain('No held items match “zzz”')
    expect(h).toContain('Clear search')
  })
  it('a new tenant gets a compact empty state', () => {
    const h = html('/', { idp: true, empty: true })
    expect(h).toContain('Nothing in quarantine')
    expect(h).toContain('py-8')
  })
  it('leaves the Current markup alone', () => {
    const before = currentMarkup(html())
    html('/', { idp: true })
    expect(currentMarkup(html())).toBe(before)
  })
})
