import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { DeviceActivityPage } = await import('./DeviceActivityPage')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DeviceActivityPage /></MemoryRouter>)
}

describe('Device activity — Current look is pinned', () => {
  it('every device', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('one device', () => expect(currentMarkup(html('/?device=d-iOS-u-1-1'))).toMatchSnapshot())
})
