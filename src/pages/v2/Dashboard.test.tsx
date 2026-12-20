import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false, noPolicies: false, fresh: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The store seeds from '@/data' when it mounts; getters let one test start with no policies or no sources.
vi.mock('@/data', async (orig) => {
  const m = await orig<typeof import('@/data')>()
  const out: Record<string, unknown> = { ...m }
  Object.defineProperty(out, 'seedPolicies', { get: () => (env.noPolicies ? [] : m.seedPolicies), enumerable: true })
  Object.defineProperty(out, 'seedConfigurations', { get: () => (env.fresh ? [] : m.seedConfigurations), enumerable: true })
  return out
})

const { Dashboard } = await import('./Dashboard')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

function html({ idp = false, noPolicies = false, fresh = false } = {}) {
  Object.assign(env, { idp, noPolicies, fresh })
  return renderToStaticMarkup(<MemoryRouter><DataDiscoveryProvider><TooltipProvider><Dashboard /></TooltipProvider></DataDiscoveryProvider></MemoryRouter>)
}

describe('Data overview — Current look is pinned', () => {
  it('sample data', () => expect(currentMarkup(html())).toMatchSnapshot())
})

const solid = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('Data overview — IDP look', () => {
  const h = html({ idp: true })
  it('draws every panel flat', () => {
    const cards = h.match(/<div data-slot="card"[^>]*>/g) ?? []
    expect(cards.length).toBeGreaterThan(5)
    for (const c of cards) expect(c).toContain('idp:shadow-none')
  })
  it('softens the panel header rules', () => {
    const heads = h.match(/<div class="flex items-center justify-between border-b px-5 py-3.5[^"]*"/g) ?? []
    expect(heads.length).toBeGreaterThan(5)
    for (const t of heads) expect(t).toContain('idp:border-border-subtle')
  })
  it('keeps one solid button with sample data', () => expect(solid(h)).toBe(1))
  it('keeps one solid button with no policies: Create policy is outlined', () => {
    const none = html({ idp: true, noPolicies: true })
    expect(none).toContain('No policies yet.')
    expect(solid(none)).toBe(1)
    expect(none).toMatch(/data-variant="outline"[^>]*>(?:<a[^>]*>)?<svg[^>]*lucide-plus[\s\S]*?Create policy/)
  })
  it('keeps one solid button with no sources yet', () => {
    const fresh = html({ idp: true, fresh: true })
    expect(fresh).toContain('Connect your first data source')
    expect(solid(fresh)).toBe(1)
  })
})
