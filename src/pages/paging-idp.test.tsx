// IDP lists page at 25. The seeds hold fewer than 25 rows, so this file grows them to 30
// to prove page 1 shows exactly 25 rows and the pager names the range.
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

const N = 30
const grow = <T extends { id: string }>(list: T[]) => Array.from({ length: N }, (_, i) => ({ ...list[i % list.length], id: `${list[i % list.length].id}-x${i}` }))

vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => true }))
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/data/cloudApps', async (orig) => {
  const m = await orig<typeof import('@/data/cloudApps')>()
  return { ...m, useCloudApps: () => grow(m.useCloudApps()) }
})
vi.mock('@/data', async (orig) => {
  const m = await orig<typeof import('@/data')>()
  return { ...m, seedScans: grow(m.seedScans), seedFindings: grow(m.seedFindings) }
})

const { CloudAppsOverview } = await import('./cloudApps/CloudAppsOverview')
const { Results } = await import('./v2/Results')
const { ScanJobs } = await import('./v2/ScanJobs')
const { DataDiscoveryProvider } = await import('@/store/DataDiscoveryContext')
const { TooltipProvider } = await import('@/components/ui/tooltip')

const render = (url: string, el: React.ReactElement) => renderToStaticMarkup(
  <MemoryRouter initialEntries={[url]}><DataDiscoveryProvider><TooltipProvider>{el}</TooltipProvider></DataDiscoveryProvider></MemoryRouter>)
const bodyRows = (h: string) => {
  const body = h.slice(h.indexOf('<tbody'), h.indexOf('</tbody>'))
  expect(body).not.toBe('')
  return (body.match(/<tr[ >]/g) ?? []).length
}

describe.each([
  ['Cloud apps', '/cloud-apps', CloudAppsOverview],
  ['Findings', '/data-discovery/results', Results],
  ['Scan jobs', '/data-discovery/scans', ScanJobs],
] as const)('%s under IDP with 30 rows', (_name, url, Page) => {
  const h = render(url, <Page />)
  it('shows 25 rows on page 1', () => expect(bodyRows(h)).toBe(25))
  it('names the range in the pager', () => expect(h.slice(h.indexOf('data-slot="pager"'))).toMatch(/1–25 of 30/))
})
