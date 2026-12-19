import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { EventExplorer } = await import('./EventExplorer')
function html(url = '/', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><EventExplorer /></MemoryRouter>)
}

describe('EventExplorer — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/', { empty: true }))).toMatchSnapshot())
})
