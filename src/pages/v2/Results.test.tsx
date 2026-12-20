import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { Results } = await import('./Results')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/data-discovery/results', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DataDiscoveryProvider><TooltipProvider><Results /></TooltipProvider></DataDiscoveryProvider></MemoryRouter>)
}

describe('Findings — Current look is pinned', () => {
  it('Files tab, no filters', () => expect(currentMarkup(html())).toMatchSnapshot())
})
