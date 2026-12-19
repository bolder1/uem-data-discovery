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

describe('All policies — IDP look', () => {
  it('puts search and filters in a PageBar with Create policy last', () => {
    look.idp = true
    const h = html()
    expect(h).toContain('data-slot="page-bar"')
    const bar = h.slice(h.indexOf('data-slot="page-bar"'))
    expect(bar.indexOf('Search policies')).toBeLessThan(bar.indexOf('Create policy'))
  })
  it('has a select-all checkbox, a row checkbox and a row menu per row, and no arrow column', () => {
    look.idp = true
    const h = html()
    expect(h).toContain('aria-label="Select all policies on this page"')
    expect(h.match(/aria-label="Select Policy \d+"/g)).toHaveLength(25)
    expect(h.match(/aria-label="Actions for Policy \d+"/g)).toHaveLength(25)
    expect(h).not.toContain('lucide-arrow-right')
  })
  it('pages the list: 25 rows, then a pager reading 1–25 of 30', () => {
    look.idp = true
    const h = html()
    expect(h).toContain('data-slot="pager"')
    expect(h).toContain('1–25 of 30')
    expect(h).not.toMatch(/\d+ policies</)
  })
  it('lets type, platforms and last changed wrap so the action column stays on screen', () => {
    look.idp = true
    const row = html().split('<tbody')[1].split('</tr>')[0]
    expect(row.match(/<td[^>]*whitespace-normal/g)).toHaveLength(3)
  })
  it('keeps the checkbox column left-aligned (CLAUDE.md: only the action column is centred)', () => {
    look.idp = true
    const h = html()
    expect(h).not.toMatch(/<th[^>]*text-center[^>]*>(?:(?!<\/th>).)*Select all/)
    expect(h).not.toMatch(/<td[^>]*text-center[^>]*>(?:(?!<\/td>).)*aria-label="Select Policy/)
  })
  it('says what found nothing and offers to clear it', () => {
    look.idp = true
    const h = html('/policies?q=zzz&type=Web')
    expect(h).toContain('No policies match “zzz”')
    expect(h).toContain('Clear search and filters')
  })
})
