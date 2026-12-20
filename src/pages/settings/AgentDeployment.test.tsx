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

describe('Agent deployment — IDP look', () => {
  const idp = (o: { empty?: boolean } = {}) => html('/settings/agent', { idp: true, ...o })
  it('flattens the coverage, package, versions and switch cards', () => {
    const h = idp()
    // The three SummaryCard tiles are flat already; the other six cards join them.
    expect(h.match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(9)
    expect(h.match(/data-slot="card"/g)).toHaveLength(9)
  })
  it('shows the current version in brand and older ones in grey', () => {
    const h = idp()
    expect(h).toMatch(/bg-success-500 idp:bg-brand/)
    expect(h).toMatch(/bg-warning-500 idp:bg-gray-500/)
  })
  it('softens the command blocks’ border', () => expect(idp().match(/<pre class="[^"]*idp:border-border-subtle/g)).toHaveLength(3))
  it('greys the version table head', () => expect(idp()).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/))
  it('shows a compact empty state on a new tenant', () => {
    const h = idp({ empty: true })
    expect(h).toContain('No agents installed yet')
    expect(h).toContain('py-8')
  })
  it('has no solid button', () => { expect(solids(idp())).toBe(0); expect(solids(idp({ empty: true }))).toBe(0) })
})
