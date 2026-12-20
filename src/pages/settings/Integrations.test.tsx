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

const { Integrations } = await import('./Integrations')

function html(url = '/settings/integrations', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/settings/integrations" element={<Integrations />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('Integrations — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/settings/integrations', { empty: true }))).toMatchSnapshot())
})

describe('Integrations — IDP look', () => {
  const idp = (o: { empty?: boolean } = {}) => html('/settings/integrations', { idp: true, ...o })
  it('flattens every integration card', () => {
    const h = idp()
    expect(h.match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(h.match(/data-slot="card"/g)!.length)
  })
  it('shows connected in brand and needs attention in grey', () => {
    const h = idp()
    expect(h).toMatch(/bg-success-500 idp:bg-brand/)
    expect(h).toMatch(/bg-warning-500 idp:bg-gray-500/)
  })
  it('keeps the brand icon tint on connected cards', () => expect(idp()).toMatch(/rounded-lg bg-brand\/10 text-brand"/))
  it('has no solid button', () => { expect(solids(idp())).toBe(0); expect(solids(idp({ empty: true }))).toBe(0) })
})

describe('Integrations — a failing connection does not look healthy under IDP', () => {
  /** The markup of one integration card, from its name to the next card. */
  const card = (h: string, name: string) => { const i = h.indexOf(`>${name}</h3>`); return h.slice(h.lastIndexOf('data-slot="card"', i), i) }
  it('keeps the brand icon tint for Connected only', () => {
    const h = html('/settings/integrations', { idp: true })
    expect(card(h, 'Splunk')).toMatch(/bg-brand\/10 text-brand"/)
    expect(card(h, 'Syslog')).toMatch(/bg-brand\/10 text-brand idp:bg-muted idp:text-muted-foreground"/)
  })
})
