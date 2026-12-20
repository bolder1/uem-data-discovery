import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
// The decisions store has no server snapshot; a static render reads its client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

const { CloudAppsOverview } = await import('./CloudAppsOverview')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/cloud-apps', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><CloudAppsOverview /></MemoryRouter>)
}

describe('Cloud apps — Current look is pinned', () => {
  it('sample tenant, all apps', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/cloud-apps', { empty: true }))).toMatchSnapshot())
  it('blocked apps', () => expect(currentMarkup(html('/cloud-apps?decision=Blocked'))).toMatchSnapshot())
})
