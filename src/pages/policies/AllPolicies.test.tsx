import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { UnifiedPolicy } from '@/lib/allPolicies'

const look = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => look.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => false }))

const SAMPLE: UnifiedPolicy[] = Array.from({ length: 30 }, (_, i) => ({
  id: `p${i}`, name: `Policy ${i}`, description: `About ${i}`, type: i % 2 ? 'Web' : 'Device control',
  platforms: ['Windows'], assignedTo: i % 3 ? ['All devices'] : [], enabled: i % 5 !== 0,
  updatedAt: `2026-12-${String(30 - (i % 28)).padStart(2, '0')}T10:00:00`, updatedBy: 'meera',
  editTo: i % 4 ? `/policies/${i}` : undefined,
}))
vi.mock('@/lib/allPolicies', async (orig) => ({ ...(await orig<typeof import('@/lib/allPolicies')>()), useAllPolicies: () => SAMPLE }))

const { AllPolicies } = await import('./AllPolicies')
const html = (url = '/policies') => renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><AllPolicies /></MemoryRouter>)

describe('All policies — Current look is pinned', () => {
  it('list', () => { look.idp = false; expect(html()).toMatchSnapshot() })
  it('no matches', () => { look.idp = false; expect(html('/policies?q=zzz')).toMatchSnapshot() })
})
