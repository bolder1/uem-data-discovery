import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { DevicesList } = await import('./DevicesList')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/devices', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DevicesList /></MemoryRouter>)
}

describe('All devices — Current look is pinned', () => {
  it('iOS tab', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('macOS tab', () => expect(currentMarkup(html('/devices?os=macos'))).toMatchSnapshot())
})
