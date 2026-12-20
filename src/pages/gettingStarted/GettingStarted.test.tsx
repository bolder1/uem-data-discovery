import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
const gs = vi.hoisted(() => ({ platforms: [] as string[], done: [] as string[] }))
vi.mock('@/lib/useGettingStarted', () => ({ useGettingStarted: () => ({ state: { platforms: gs.platforms, done: gs.done }, setPlatforms: () => {}, markDone: () => {} }) }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const { GettingStarted } = await import('./GettingStarted')

function html(url = '/getting-started', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/getting-started" element={<GettingStarted />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('GettingStarted — Current look is pinned', () => {
  it('no platforms yet', () => { gs.platforms = []; gs.done = []; expect(currentMarkup(html())).toMatchSnapshot() })
  it('Windows and iPhone, nothing done', () => { gs.platforms = ['windows', 'ios']; gs.done = []; expect(currentMarkup(html())).toMatchSnapshot() })
  it('Windows and iPhone, required done', () => { gs.platforms = ['windows', 'ios']; gs.done = ['winEnroll', 'apns']; expect(currentMarkup(html())).toMatchSnapshot() })
})
