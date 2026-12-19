import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The onboarding and setup stores have no server snapshot; a static render reads their client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))

const { Enrollment } = await import('./Enrollment')
/** Current markup, with React's generated ids made stable: they shift when the tree gains a branch, without any visible change. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html(url = '/?platform=windows', { idp = false, empty = false } = {}) {
  env.idp = idp
  env.empty = empty
  return renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><Enrollment /></MemoryRouter>)
}

describe('Enroll devices — Current look is pinned', () => {
  it('Windows', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('macOS', () => expect(currentMarkup(html('/?platform=macos'))).toMatchSnapshot())
  it('Android, blocked', () => expect(currentMarkup(html('/?platform=android'))).toMatchSnapshot())
  it('arriving from Welcome', () => expect(currentMarkup(html('/?platform=windows&from=welcome'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(html('/?platform=windows', { empty: true }))).toMatchSnapshot())
})

describe('Enroll devices — IDP look', () => {
  it('styles the platform picker as IDP line tabs', () => {
    const h = html('/?platform=windows', { idp: true })
    expect(h).toMatch(/role="tablist" aria-label="Platform" class="[^"]*idp:border-border-subtle/)
    const tabs = h.match(/<button type="button" role="tab" aria-selected="(true|false)" class="[^"]*"/g) ?? []
    expect(tabs).toHaveLength(5)
    const [on, ...rest] = [...tabs.filter((t) => t.includes('"true"')), ...tabs.filter((t) => t.includes('"false"'))]
    expect(on).toContain('idp:text-primary')
    // The idp: rule outranks a plain hover:, so the hover needs its own idp: class.
    for (const t of rest) expect(t).toContain('idp:text-text-tertiary idp:hover:text-foreground')
  })
  it('numbers the steps with Stepper discs', () => {
    const discs = html('/?platform=macos', { idp: true }).match(/<span class="[^"]*rounded-full[^"]*idp:size-6[^"]*">\d</g) ?? []
    expect(discs).toHaveLength(3)
    for (const d of discs) expect(d).toContain('idp:bg-gray-500 idp:text-white idp:text-[13px]')
  })
  it('puts a notice Callout in place of the steps when a prerequisite is missing', () => {
    const h = html('/?platform=android', { idp: true })
    expect(h).toMatch(/class="[^"]*bg-warning-50 text-warning-900[^"]*"/)
    expect(h).toMatch(/<strong class="[^"]*">Finish “Bind Android Enterprise” first<\/strong>/)
    expect(h).toContain('Android can’t enroll until then.')
    expect(h).toMatch(/href="\/getting-started"[^>]*>Set it up/)
    expect(h).not.toContain('<ol')
  })
  it('turns the welcome banner into an info Callout that can be dismissed', () => {
    const h = html('/?platform=windows&from=welcome', { idp: true })
    expect(h).toMatch(/class="[^"]*bg-primary\/5 text-foreground[^"]*"[^]*You’re set\./)
    expect(h).toMatch(/aria-label="Dismiss"/)
  })
  it('lists recently enrolled devices in 52px rows with quiet meta', () => {
    const h = html('/?platform=windows', { idp: true })
    expect(h).toMatch(/<ul class="[^"]*idp:divide-border-subtle[^"]*"><li><a[^>]*class="[^"]*idp:min-h-13 idp:py-1\.5/)
    expect(h).toMatch(/idp:text-\[13px\] idp:text-text-tertiary">iPadOS · /)
  })
  it('gives Requests the same heading as Recently enrolled', () => {
    const title = (h: string, t: string) => h.match(new RegExp(`<h2 class="([^"]*)">${t}`))?.[1]
    const a = title(html('/?platform=windows', { idp: true }), 'Recently enrolled')
    const b = title(html('/?platform=windows', { idp: true, empty: true }), 'Requests')
    expect(a).toContain('idp:')
    expect(b).toBe(a)
  })
})
