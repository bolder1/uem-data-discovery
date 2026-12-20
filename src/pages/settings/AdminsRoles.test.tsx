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

const { AdminsRoles } = await import('./AdminsRoles')

function html(url = '/settings/admins', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/settings/admins" element={<AdminsRoles />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('AdminsRoles — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/settings/admins', { empty: true }))).toMatchSnapshot())
  it('roles tab', () => expect(currentMarkup(html('/settings/admins?tab=roles'))).toMatchSnapshot())
})

describe('Admins and roles — IDP look', () => {
  const idp = (url = '/settings/admins', o: { empty?: boolean } = {}) => html(url, { idp: true, ...o })
  it('puts no count on the Admins tab', () => {
    expect(idp()).toMatch(/data-slot="tabs-trigger"[^>]*>Admins<\/button>/)
  })
  it('labels the action column for screen readers only', () => {
    expect(idp()).toMatch(/<th[^>]*><span class="sr-only">Actions<\/span><\/th>/)
  })
  it('uses the shared row menu for every admin but you', () => {
    const h = idp()
    expect(h.match(/aria-label="Actions for [^"]+"/g)).toHaveLength(5)
    expect(h).toContain('lucide-ellipsis-vertical')
    expect(h).not.toContain('lucide-ellipsis"')
  })
  it('shows MFA on in brand and not set up in grey', () => {
    const h = idp()
    expect(h).toMatch(/bg-success-500 idp:bg-brand/)
    expect(h).toMatch(/bg-warning-500 idp:bg-gray-500/)
  })
  it('has no solid button, even with approvals waiting', () => {
    const h = idp()
    expect(h).toContain('Approve')
    expect(solids(h)).toBe(0)
  })
  it('flattens the table, approvals and role cards', () => {
    expect(idp().match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(2)
    expect(idp('/settings/admins?tab=roles').match(/data-slot="card" class="[^"]*idp:shadow-none/g)?.length).toBeGreaterThanOrEqual(5)
  })
  it('makes the approvals icon tile neutral', () => {
    expect(idp()).toMatch(/rounded-lg bg-brand\/10 text-brand idp:bg-muted idp:text-muted-foreground"><svg[^>]*lucide-shield-check/)
  })
  it('shows a compact note on a new tenant', () => {
    const h = idp('/settings/admins', { empty: true })
    expect(h).toContain('the only admin')
    expect(h).toContain('py-8')
  })
})
