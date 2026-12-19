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
