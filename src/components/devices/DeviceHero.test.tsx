import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { inventory } from '@/data/deviceInventory'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
const { DeviceHero } = await import('./DeviceHero')

const iphone = inventory.find((d) => d.platform === 'iOS' && !d.lostMode)!
const macNoAgent = inventory.find((d) => d.platform === 'macOS' && !d.agentVersion)!
const lost = inventory.find((d) => d.lostMode)!
const html = (d: typeof iphone, idp = false) => { env.idp = idp; return renderToStaticMarkup(<DeviceHero d={d} />) }

describe('Device page head — Current look is pinned', () => {
  it('has the three devices it needs', () => expect([iphone, macNoAgent, lost].every(Boolean)).toBe(true))
  it('iPhone', () => expect(currentMarkup(html(iphone))).toMatchSnapshot())
  it('Mac without the agent', () => expect(currentMarkup(html(macNoAgent))).toMatchSnapshot())
  it('device in Lost Mode', () => expect(currentMarkup(html(lost))).toMatchSnapshot())
})

describe('Device page head — IDP look', () => {
  it('is a flat card with a 20px bold title', () => {
    const h = html(iphone, true)
    expect(h).toMatch(/data-slot="card" class="[^"]*idp:rounded-xl idp:shadow-none/)
    expect(h).toMatch(/<h1 class="[^"]*idp:text-xl idp:font-bold/)
  })
  it('shows freshness as a pill, so its dot hides', () =>
    expect(html(iphone, true)).toMatch(/data-slot="pill" class="[^"]*idp:rounded-md idp:border-transparent[^"]*">.*Active · checked in/))
  it('gives the vitals quiet labels on a plain strip', () => {
    const h = html(iphone, true)
    expect(h).toMatch(/idp:text-\[13px\] idp:font-normal idp:text-text-tertiary">Operating system/)
    expect(h).toMatch(/class="[^"]*bg-muted\/30[^"]*idp:bg-transparent/)
  })
  it('adds no pill marker under Current', () => expect(html(iphone)).not.toContain('data-slot="pill"'))
})
