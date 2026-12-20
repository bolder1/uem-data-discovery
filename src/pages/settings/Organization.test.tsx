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

const { Organization } = await import('./Organization')
const { solidSave } = await import('./solidSave')

function html(url = '/settings/organization', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/settings/organization" element={<Organization />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('Organization — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html())).toMatchSnapshot())
})

describe('Organization — IDP look', () => {
  const idp = () => html('/settings/organization', { idp: true })
  it('flattens the three section cards', () => {
    expect(idp().match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(3)
  })
  it('makes the section icon tiles neutral', () => {
    expect(idp().match(/idp:bg-muted idp:text-muted-foreground/g)).toHaveLength(3)
  })
  it('softens the read rows’ dividers', () => {
    expect(idp()).toMatch(/<dl class="[^"]*idp:divide-border-subtle/)
  })
  it('has no solid button while nothing is being edited', () => expect(solids(idp())).toBe(0))
})

describe('solidSave — one solid Save on the page', () => {
  it('is solid when no card holds it', () => expect(solidSave(null, 'profile')).toBe('default'))
  it('is solid for the card that holds it', () => expect(solidSave('profile', 'profile')).toBe('default'))
  it('is outlined for the other card', () => expect(solidSave('profile', 'session')).toBe('outline'))
})
