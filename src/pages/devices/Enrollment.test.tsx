import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The onboarding and setup stores have no server snapshot; a static render reads their client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { Enrollment } = await import('./Enrollment')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/?platform=windows', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><Enrollment /></MemoryRouter>)
}

describe('Enroll devices — Current look is pinned', () => {
  it('Windows', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('macOS', () => expect(currentMarkup(html('/?platform=macos'))).toMatchSnapshot())
  it('Android, blocked', () => expect(currentMarkup(html('/?platform=android'))).toMatchSnapshot())
  it('arriving from Welcome', () => expect(currentMarkup(html('/?platform=windows&from=welcome'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/?platform=windows', { empty: true }))).toMatchSnapshot())
})
