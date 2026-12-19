import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { DeviceActivityPage } = await import('./DeviceActivityPage')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false } = {}) {
  env.idp = idp
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DeviceActivityPage /></MemoryRouter>)
}

describe('Device activity — Current look is pinned', () => {
  it('every device', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('one device', () => expect(currentMarkup(html('/?device=d-iOS-u-1-1'))).toMatchSnapshot())
})

describe('Device activity — IDP look', () => {
  it('shows the four counts as IDP filter tiles, All commands chosen', () => {
    const h = html('/', { idp: true })
    const tiles = h.match(/<button type="button" aria-pressed="(true|false)" class="[^"]*"/g) ?? []
    expect(tiles).toHaveLength(4)
    for (const t of tiles) expect(t).toMatch(/idp:rounded-xl.*idp:px-5 idp:py-4/)
    // tailwind-merge swaps the chosen tile's grey edge and white fill for the brand ones.
    const [on, ...rest] = [...tiles.filter((t) => t.includes('aria-pressed="true"')), ...tiles.filter((t) => t.includes('aria-pressed="false"'))]
    expect(on).toContain('idp:border-brand idp:bg-brand-50 idp:hover:border-brand')
    expect(on).not.toContain('idp:border-border')
    for (const t of rest) expect(t).toContain('idp:border-border idp:bg-card')
    expect(rest).toHaveLength(3)
  })
  it('shows "Need follow-up" in the text colour, not red', () =>
    expect(html('/', { idp: true })).toMatch(/Need follow-up<\/p><p class="[^"]*text-danger-600[^"]*idp:text-foreground[^"]*">\d+</))
  it('puts search, Platform and Sent by in a PageBar', () => {
    const h = html('/', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'), h.indexOf('<table'))
    expect(bar).toMatch(/placeholder="Search activity" aria-label="Search activity"/)
    for (const l of ['aria-label="Platform"', 'aria-label="Sent by"']) expect(bar).toContain(l)
  })
  it('shows status as IDP pills and pages 25 rows with the shared pager', () => {
    const h = html('/', { idp: true })
    expect(h).toMatch(/data-slot="pill" class="[^"]*idp:rounded-md idp:border-transparent/)
    expect(h.match(/<tr[^>]*cursor-pointer/g)).toHaveLength(25)
    expect(h).toContain('data-slot="pager"')
    expect(h).toMatch(/1–25 of \d+/)
  })
})
