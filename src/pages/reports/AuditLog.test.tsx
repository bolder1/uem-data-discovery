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
import { auditLog } from '@/data/auditLog'

const { AuditLog } = await import('./AuditLog')

function html(url = '/reports/audit', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports/audit" element={<AuditLog />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('AuditLog — Current look is pinned', () => {
  it('sample', () => expect(currentMarkup(html('/reports/audit'))).toMatchSnapshot())
  it('all time', () => expect(currentMarkup(html('/reports/audit?range=any'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/reports/audit', { empty: true }))).toMatchSnapshot())
  it('an entry open', () => expect(currentMarkup(html(`/reports/audit?id=${auditLog[0].id}`))).toMatchSnapshot())
  it('no match', () => expect(currentMarkup(html('/reports/audit?q=zzzz'))).toMatchSnapshot())
})
