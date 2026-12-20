import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
const gs = vi.hoisted(() => ({ platforms: [] as string[], done: [] as string[] }))
vi.mock('@/lib/useGettingStarted', () => ({ useGettingStarted: () => ({ state: { platforms: gs.platforms, done: gs.done }, setPlatforms: () => {}, markDone: () => {} }) }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const { GettingStarted } = await import('./GettingStarted')

function html(url = '/getting-started', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><TooltipProvider><Routes><Route path="/getting-started" element={<GettingStarted />} /></Routes></TooltipProvider></MemoryRouter>)
}
/** Solid (primary) buttons in some markup. */
export const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('GettingStarted — Current look is pinned', () => {
  it('no platforms yet', () => { gs.platforms = []; gs.done = []; expect(currentMarkup(html())).toMatchSnapshot() })
  it('Windows and iPhone, nothing done', () => { gs.platforms = ['windows', 'ios']; gs.done = []; expect(currentMarkup(html())).toMatchSnapshot() })
  it('Windows and iPhone, required done', () => { gs.platforms = ['windows', 'ios']; gs.done = ['winEnroll', 'apns']; expect(currentMarkup(html())).toMatchSnapshot() })
})

describe('Getting started — IDP look', () => {
  const idp = (platforms: string[], done: string[] = []) => { gs.platforms = platforms; gs.done = done; return html('/getting-started', { idp: true }) }
  /** The text between a step's title and the next step's title. */
  const row = (h: string, title: string, next: string) => h.slice(h.indexOf(title), h.indexOf(next))

  it('gives only the first required step a solid button', () => {
    const h = idp(['windows', 'ios'])
    expect(solids(h)).toBe(1)
    expect(solids(row(h, 'Turn on Windows enrollment', 'Connect Microsoft Entra ID'))).toBe(1)
  })
  it('moves the solid button down once that step is done', () => {
    const h = idp(['windows', 'ios'], ['winEnroll'])
    expect(solids(h)).toBe(1)
    expect(solids(row(h, 'Upload Apple push certificate', 'Connect Apple Business Manager'))).toBe(1)
  })
  it('has no solid button once every required step is done', () => {
    expect(solids(idp(['windows', 'ios'], ['winEnroll', 'apns']))).toBe(0)
  })
  it('shows Done in brand and Required in dark text, not red', () => {
    const h = idp(['windows', 'ios'], ['winEnroll'])
    expect(h).toMatch(/text-success-600 idp:text-brand/)
    expect(h).toMatch(/text-danger-600 idp:text-foreground/)
  })
  it('flattens the step cards and softens their dividers', () => {
    const h = idp(['windows', 'ios'])
    expect(h.match(/data-slot="card" class="[^"]*idp:divide-border-subtle[^"]*idp:shadow-none/g)).toHaveLength(3)
  })
  it('asks the platform question with IDP heading and one solid button', () => {
    const h = idp([])
    expect(h).toMatch(/<h1 class="[^"]*idp:text-xl idp:font-bold/)
    expect(solids(h)).toBe(1)
  })
})

describe('Platform question — IDP tiles', () => {
  it('marks picked tiles with the IDP choice style and the rest with its hover', async () => {
    const { PlatformQuestion } = await import('@/components/gettingStarted/PlatformQuestion')
    const { IDP_CHOICE_ON, IDP_CHOICE_OFF, IDP_FOCUS } = await import('@/components/ui/look')
    const h = renderToStaticMarkup(<PlatformQuestion initial={['windows']} onContinue={() => {}} />)
    const tiles = h.match(/<button type="button" aria-pressed="[a-z]+" class="[^"]*"/g)!
    expect(tiles).toHaveLength(5)
    expect(tiles.filter((t) => t.includes(IDP_CHOICE_ON))).toHaveLength(1)
    expect(tiles.filter((t) => t.includes(IDP_CHOICE_OFF))).toHaveLength(4)
    for (const t of tiles) expect(t).toContain(IDP_FOCUS)
  })
})
