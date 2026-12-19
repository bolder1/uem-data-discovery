import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The patch store has no server snapshot; a static render reads its client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { Patches } = await import('./Patches')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><Patches /></MemoryRouter>)
}

describe('Patches — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('critical only', () => expect(currentMarkup(html('/?severity=Critical'))).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/', { empty: true }))).toMatchSnapshot())
})

describe('Patches — IDP look', () => {
  it('puts search, Severity and Platform in a PageBar, without the count or Clear filters', () => {
    const h = html('/?severity=Critical', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
    expect(bar).toMatch(/placeholder="Search updates" aria-label="Search patches"/)
    for (const l of ['aria-label="Severity"', 'aria-label="Platform"']) expect(bar).toContain(l)
    expect(bar).not.toMatch(/\d+ updates|Clear filters/)
  })
  it('uses the shared row menu, an sr-only action header and the pager', () => {
    const h = html('/', { idp: true })
    expect(h).toContain('lucide-ellipsis-vertical')
    expect(h).not.toContain('lucide-ellipsis"')
    expect(h).toMatch(/<th[^>]*text-center[^>]*><span class="sr-only">Actions<\/span><\/th>/)
    expect(h).toContain('data-slot="pager"')
    expect(h).toMatch(/1–\d+ of \d+/)
  })
  it('names the search when nothing matches', () =>
    expect(html('/?q=zzz', { idp: true })).toMatch(/No updates match .zzz./))
  it('keeps a compact empty state on a new tenant', () =>
    expect(html('/', { idp: true, empty: true })).toMatch(/border-dashed[^"]*py-8/))
})
