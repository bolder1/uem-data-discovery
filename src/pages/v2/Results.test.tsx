import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { Results } = await import('./Results')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/data-discovery/results', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DataDiscoveryProvider><TooltipProvider><Results /></TooltipProvider></DataDiscoveryProvider></MemoryRouter>)
}

describe('Findings — Current look is pinned', () => {
  it('Files tab, no filters', () => expect(currentMarkup(html())).toMatchSnapshot())
})

describe('Findings — IDP look', () => {
  const h = html('/data-discovery/results', { idp: true })
  const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
  it('puts the search and the filters in a PageBar, the search 240px wide', () => {
    expect(h).toContain('data-slot="page-bar"')
    expect(bar).toMatch(/<div class="relative w-60">/)
    expect(bar).toMatch(/<input[^>]*data-slot="input"[^>]*placeholder="Search files…" aria-label="Search files"/)
  })
  it('keeps the tabs free of counts', () => {
    expect(h).toMatch(/role="tab"[^>]*>Files<\/button>/)
    expect(h).toMatch(/role="tab"[^>]*>Containers &amp; Buckets<\/button>/)
  })
  it('pages the files at 25 with the shared pager and drops the "Showing" line', () => {
    expect(h).toContain('data-slot="pager"')
    const rows = h.slice(h.indexOf('<tbody'), h.indexOf('</tbody>')).match(/<tr /g) ?? []
    expect(rows.length).toBeLessThanOrEqual(25)
    expect(h).not.toMatch(/Showing \d+ of \d+ findings/)
  })
  it('shows the shared no-match state when a scan has no findings', () => {
    const none = html('/data-discovery/results?scan=no-such-scan', { idp: true })
    expect(none).toMatch(/No findings match/)
    expect(none).not.toContain('Adjust the filters above to widen the search.')
    expect(none).toMatch(/<button[^>]*>Clear filters<\/button>/)
  })
  it('rounds the filter chips like other IDP chips', () => {
    const chip = html('/data-discovery/results?scan=no-such-scan', { idp: true }).match(/<button type="button" class="[^"]*">Latest scan/)?.[0] ?? ''
    expect(chip).toContain('idp:rounded-md')
  })
})
