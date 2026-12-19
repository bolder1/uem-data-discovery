import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { EventExplorer } = await import('./EventExplorer')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><EventExplorer /></MemoryRouter>)
}

describe('EventExplorer — Current look is pinned', () => {
  it('list', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('no matches', () => expect(currentMarkup(html('/?q=zzz'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/', { empty: true }))).toMatchSnapshot())
})

describe('EventExplorer — IDP look', () => {
  it('puts the monospace search, Source and Time range in a PageBar', () => {
    const h = html('/', { idp: true })
    const bar = h.slice(h.indexOf('data-slot="page-bar"'))
    expect(h).toContain('data-slot="page-bar"')
    expect(bar).toMatch(/aria-label="Search events"[^>]*font-mono|font-mono[^>]*aria-label="Search events"/)
    for (const l of ['aria-label="Source"', 'aria-label="Time range"']) expect(bar).toContain(l)
  })
  it('has a search example short enough for its field', () =>
    expect(html('/', { idp: true })).toContain('placeholder="Search events, e.g. user:rohit usb"'))
  it('keeps the histogram and pages the table at 25 rows', () => {
    const h = html('/', { idp: true })
    expect(h).toContain('Events over time')
    const total = Number(h.match(/(\d+) events · /)?.[1])
    expect(total).toBeGreaterThan(0)
    expect(h).toContain(`1–${Math.min(25, total)} of ${total}`)
    expect((h.match(/<tr/g) ?? []).length - 1).toBe(Math.min(25, total))
  })
  it('names the search that found nothing', () => {
    const h = html('/?q=zzz', { idp: true })
    expect(h).toContain('No events match “zzz”')
    expect(h).toContain('Clear search')
  })
  it('leaves the Current markup alone', () => {
    const before = currentMarkup(html())
    html('/', { idp: true })
    expect(currentMarkup(html())).toBe(before)
  })
})
