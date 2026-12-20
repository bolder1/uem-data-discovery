import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'
import { WindowsPolicyProvider } from '@/store/WindowsPolicyContext'
import { ProfilesProvider } from '@/store/ProfilesContext'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
// Stores here have no server snapshot; a static render reads the client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const { ReportView } = await import('./ReportView')
const IDS = ['inventory', 'compliance', 'inactive-devices', 'public-exposure', 'incidents-by-source', 'shadow-it', 'cis-windows']

function html(url = '', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports/:reportId" element={<ReportView />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('ReportView — Current look is pinned', () => {
  for (const id of IDS) it(id, () => expect(currentMarkup(html(`/reports/${id}`))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/reports/inventory', { empty: true }))).toMatchSnapshot())
  it('not found', () => expect(currentMarkup(html('/reports/nope'))).toMatchSnapshot())
})

describe('Report view — IDP look', () => {
  const idp = (id: string, o: { empty?: boolean } = {}) => html(`/reports/${id}`, { idp: true, ...o })
  const solid = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

  it('has one solid button, with data and on a new tenant', () => {
    expect(solid(idp('inventory'))).toBe(1)
    expect(solid(idp('inventory', { empty: true }))).toBe(1)
  })
  it('pages the table at 25 instead of the Showing line', () => {
    const h = idp('compliance')
    expect(h).not.toContain('Showing')
    expect(h).toContain('1–25 of 248')
  })
  it('keeps the row count line out under IDP when everything fits', () => {
    expect(idp('incidents-by-source')).not.toMatch(/>\d+ rows</)
  })
  it('flattens the chart and table cards and greys the head row', () => {
    const h = idp('compliance')
    expect(h.match(/data-slot="card" class="[^"]*idp:shadow-none/g)?.length).toBeGreaterThanOrEqual(2)
    expect(h).toMatch(/<tr[^>]*class="[^"]*idp:bg-muted/)
  })
  it('keeps red for Critical, failures and Fail, and greys or brands the rest', () => {
    const apps = idp('shadow-it')
    expect(apps).toMatch(/bg-severity-high idp:bg-gray-500/)
    expect(apps).not.toMatch(/bg-success-500(?! idp:)/)
    const cis = idp('cis-windows')
    expect(cis).toMatch(/bg-danger-500/)
    expect(cis).not.toMatch(/bg-warning-500(?! idp:)/)
    const inc = idp('incidents-by-source')
    expect(inc).not.toMatch(/bg-severity-high(?! idp:)/)
  })
  it('gives the compliance states the IDP scale', () => {
    const h = idp('compliance')
    expect(h).toMatch(/bg-success-500 idp:bg-brand/)
    expect(h).toMatch(/bg-warning-500 idp:bg-gray-500/)
  })
})
