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
import { SYNC_DOT } from '@/data/people'

const { DirectorySources } = await import('./DirectorySources')

function html(url = '/people/directory', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/people/directory" element={<DirectorySources />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('DirectorySources — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/people/directory'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/people/directory', { empty: true }))).toMatchSnapshot())
})

describe('Directory — IDP look', () => {
  const idp = (o: { empty?: boolean } = {}) => html('/people/directory', { idp: true, ...o })

  it('flattens the source cards and softens their dividers', () => {
    const h = idp()
    expect(h.match(/data-slot="card" class="[^"]*idp:shadow-none/g)).toHaveLength(4)
    expect(h).toMatch(/border-t pt-4[^"]*idp:border-border-subtle/)
  })
  it('shows Healthy in brand, Warnings in grey and keeps Failed red', () => {
    expect(SYNC_DOT.Healthy).toContain('idp:bg-brand')
    expect(SYNC_DOT.Warnings).toContain('idp:bg-gray-500')
    expect(SYNC_DOT.Failed).toBe('bg-danger-500')
    expect(idp()).toMatch(/bg-success-500 idp:bg-brand/)
  })
  it('gives the new-tenant note the IDP panel edge', () => {
    expect(idp({ empty: true })).toMatch(/rounded-xl border bg-card[^"]*idp:rounded-lg idp:border-border-subtle/)
  })
  it('has no solid button', () => {
    expect(idp()).not.toContain('data-variant="default"')
  })
})
