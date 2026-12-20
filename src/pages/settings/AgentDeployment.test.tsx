import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const { AgentDeployment } = await import('./AgentDeployment')

function html(url = '/settings/agent', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/settings/agent" element={<AgentDeployment />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('AgentDeployment — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/settings/agent', { empty: true }))).toMatchSnapshot())
})
