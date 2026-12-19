import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { DevicesList } = await import('./DevicesList')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/devices', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DevicesList /></MemoryRouter>)
}

describe('All devices — Current look is pinned', () => {
  it('iOS tab', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('macOS tab', () => expect(currentMarkup(html('/devices?os=macos'))).toMatchSnapshot())
})

describe('All devices — IDP look', () => {
  it('shows the health counts as IDP stat tiles that still filter', () => {
    const h = html('/devices', { idp: true })
    const tiles = h.match(/<button type="button" aria-pressed="false" class="[^"]*"/g) ?? []
    expect(tiles).toHaveLength(4)
    for (const t of tiles) expect(t).toContain('idp:rounded-xl idp:border-border idp:bg-card idp:px-5 idp:py-4')
    expect(h).toMatch(/idp:text-sm idp:font-normal idp:text-text-tertiary[^>]*>(<span[^>]*><\/span>)?Not compliant/)
    expect(h).toMatch(/idp:text-\[28px\] idp:leading-tight idp:font-semibold idp:text-foreground">\d+</)
  })
  it('hides the counts on the platform tabs', () =>
    expect(html('/devices', { idp: true })).toMatch(/role="tab"[^>]*>iOS<span class="[^"]*idp:hidden/))
  it('puts search, Device type and Filter in a PageBar, with Columns on the right and no Clear all', () => {
    const h = html('/devices', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
    expect(bar).toMatch(/placeholder="Search devices" aria-label="Search devices"/)
    expect(bar).toContain('aria-label="Device type"')
    expect(bar.indexOf('Filter')).toBeLessThan(bar.indexOf('Columns'))
    expect(bar).not.toContain('Clear all')
  })
  it('keeps the action header for screen readers only and rounds group chips to 6px', () => {
    const h = html('/devices', { idp: true })
    expect(h).toMatch(/<th[^>]*text-center[^>]*><span class="sr-only">Actions<\/span><\/th>/)
    expect(h).toMatch(/class="[^"]*rounded bg-secondary[^"]*idp:rounded-md/)
  })
  it('pages 25 rows with the shared pager, outside the table card', () => {
    const h = html('/devices', { idp: true })
    expect(h.match(/aria-label="Select (?!all)[^"]+"/g)).toHaveLength(25)
    expect(h).toContain('data-slot="pager"')
    expect(h).toMatch(/1–25 of \d+/)
    expect(h.indexOf('data-slot="pager"')).toBeGreaterThan(h.indexOf('</table>'))
  })
})

describe('All devices — IDP selection', () => {
  it('labels the header checkbox for this page and shows no inline selection bar', () => {
    const h = html('/devices', { idp: true })
    expect(h).toContain('aria-label="Select all devices on this page"')
    expect(h).not.toContain('Clear selection')
  })
})
