import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import type { UnifiedPolicy } from '@/lib/allPolicies'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The stores have no server snapshot; a static render reads their client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

// Three policies on Finance laptops shows the +1 overflow; one on Remote workers.
const policy = (id: string, name: string, group: string): UnifiedPolicy => ({ id, name, description: '', type: 'Device control',
  platforms: ['macOS'], assignedTo: [group], enabled: true, updatedAt: '2026-12-01T10:00:00', updatedBy: 'meera' })
const POLICIES = [policy('p1', 'Finance USB storage', 'Finance laptops'), policy('p2', 'Clipboard to browser', 'Finance laptops'),
  policy('p3', 'Print logging', 'Finance laptops'), policy('p4', 'Baseline security', 'Remote workers')]
vi.mock('@/lib/allPolicies', async (orig) => ({ ...(await orig<typeof import('@/lib/allPolicies')>()), useAllPolicies: () => POLICIES }))

const { DeviceGroups } = await import('./DeviceGroups')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DeviceGroups /></MemoryRouter>)
}

describe('Device groups — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/', { empty: true }))).toMatchSnapshot())
})

describe('Device groups — IDP look', () => {
  it('puts search and Type in a PageBar, without the count or Clear filters', () => {
    const h = html('/?type=Smart', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
    expect(bar).toMatch(/placeholder="Search groups" aria-label="Search device groups"/)
    expect(bar).toMatch(/aria-label="Type"[^>]*class="[^"]*w-40|class="[^"]*w-40[^"]*"[^>]*aria-label="Type"/)
    expect(bar).not.toMatch(/\d+ groups|Clear filters/)
  })
  it('uses the shared row menu, an sr-only action header and the pager', () => {
    const h = html('/', { idp: true })
    expect(h).toContain('lucide-ellipsis-vertical')
    expect(h).not.toContain('lucide-ellipsis"')
    expect(h).toMatch(/<th[^>]*text-center[^>]*><span class="sr-only">Actions<\/span><\/th>/)
    expect(h).toContain('data-slot="pager"')
  })
  it('names the search when nothing matches', () =>
    expect(html('/?q=zzz', { idp: true })).toMatch(/No groups match .zzz./))
  it('keeps one Create group button in a compact empty state on a new tenant', () => {
    const h = html('/', { idp: true, empty: true })
    expect(h.match(/Create group/g)).toHaveLength(1)
    expect(h).toMatch(/border-dashed[^"]*py-8/)
  })
})
