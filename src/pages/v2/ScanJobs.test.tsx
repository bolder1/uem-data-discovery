import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { seedScans } from '@/data/scans'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { ScanJobs } = await import('./ScanJobs')
const { ScanCards } = await import('@/components/v2/cards')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const wrap = (el: React.ReactElement) => renderToStaticMarkup(<MemoryRouter><DataDiscoveryProvider>{el}</DataDiscoveryProvider></MemoryRouter>)
function html({ idp = false } = {}) {
  env.idp = idp
  return wrap(<ScanJobs />)
}

describe('Scan jobs — Current look is pinned', () => {
  it('table view', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('cards view', () => expect(currentMarkup(wrap(<ScanCards scans={seedScans} />))).toMatchSnapshot())
})

describe('Scan jobs — IDP look', () => {
  const h = html({ idp: true })
  it('keeps Run scan as the one solid button', () => {
    expect(h.match(/data-variant="default"/g) ?? []).toHaveLength(1)
    expect(h).toMatch(/data-variant="default"[^>]*>.*?Run scan/)
  })
  it('lets the IDP header band show through the grey header row', () =>
    expect(h.match(/<thead[^>]*><tr[^>]*>/)?.[0]).toContain('idp:bg-muted idp:hover:bg-muted'))
  it('pages the scans with the shared pager', () => expect(h).toContain('data-slot="pager"'))
  it('keeps the status as dot and label, not a pill', () => expect(h).not.toMatch(/data-slot="pill"[^>]*>[^<]*(Completed|Running|Failed)/))
})
