import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { parseOnboarding } from '@/lib/onboarding'
import type { Platform } from '@/lib/gettingStarted'

const env = vi.hoisted(() => ({ idp: false, empty: false, platforms: ['windows'] as Platform[] }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({
  ...(await orig<typeof import('@/lib/designVariant')>()),
  useEmptyTenant: () => env.empty,
  useOnboardingVariant: () => ['a', () => {}],
}))
// The new tenant has answered Welcome and is part-way through setup, so Home shows its one next step.
vi.mock('@/lib/useOnboarding', () => ({ useOnboarding: () => ({ ...parseOnboarding(null), welcome: env.empty ? 'answered' : 'skipped' }) }))
vi.mock('@/lib/useGettingStarted', () => ({
  useGettingStarted: () => ({ state: { platforms: env.platforms, done: [] }, setPlatforms() {}, markDone() {}, reset() {} }),
}))

const { Home } = await import('./Home')

/** Sample tenant has a checklist under way; the new tenant has not picked platforms yet. */
function render(tenant: 'sample' | 'new', idp = false) {
  env.idp = idp
  env.empty = tenant === 'new'
  env.platforms = tenant === 'new' ? [] : ['windows']
  return renderToStaticMarkup(<MemoryRouter><Home /></MemoryRouter>)
}

describe('Home — Current look is pinned', () => {
  it('sample tenant', () => expect(currentMarkup(render('sample'))).toMatchSnapshot())
  it('new tenant', () => expect(currentMarkup(render('new'))).toMatchSnapshot())
})

const tags = (h: string, pred: (t: string) => boolean) => [...h.matchAll(/<[a-z][^>]*>/g)].map((m) => m[0]).filter(pred)
const solidButtons = (h: string) => tags(h, (t) => /data-slot="button"/.test(t) && /data-variant="default"/.test(t))

describe('Home — IDP look', () => {
  it('rows are 52px tall, split by subtle hairlines', () => {
    const h = render('sample', true)
    const lists = tags(h, (t) => t.startsWith('<ul') && t.includes('divide-y'))
    expect(lists.length).toBeGreaterThan(0)
    for (const l of lists) expect(l).toContain('idp:divide-border-subtle')
    const rows = tags(h, (t) => t.startsWith('<li') && /px-5 py-[34]/.test(t))
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(r).toContain('idp:min-h-13')
  })
  it('attention and activity rows fit 52px: tight padding, one line each, 13px detail', () => {
    const h = render('sample', true)
    const rows = tags(h, (t) => t.startsWith('<li') && /px-5 py-[34]/.test(t) && !t.includes('space-y-2'))
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(r).toContain('idp:py-1.5')
    const attention = tags(h, (t) => t.startsWith('<li') && t.includes('flex-wrap'))
    for (const r of attention) expect(r).toContain('idp:flex-nowrap')
    // The text lines inside those rows: every one stays on one line.
    const inRows = [...h.matchAll(/<li class="[^"]*idp:py-1\.5[^"]*">(.*?)<\/li>/g)].flatMap((m) => tags(m[1], (t) => t.startsWith('<p')))
    expect(inRows.length).toBeGreaterThan(0)
    for (const l of inRows) expect(l).toContain('idp:truncate')
    const details = inRows.filter((t) => t.includes('text-sm text-muted-foreground'))
    expect(details.length).toBeGreaterThan(0)
    for (const d of details) expect(d).toMatch(/idp:text-\[13px\] idp:leading-\[18px\]/)
  })
  it('an established tenant has no solid button', () => {
    const h = render('sample', true)
    expect(h).toContain('>Start<')
    expect(solidButtons(h)).toEqual([])
  })
  it('a new tenant has exactly one solid button: the next step', () => {
    const h = render('new', true)
    expect(h).toContain('Get started')
    const solid = solidButtons(h)
    expect(solid).toHaveLength(1)
    expect(h).toMatch(/data-variant="default"[^>]*><a[^>]*>Resume setup|<a[^>]*data-variant="default"[^>]*>Resume setup/)
  })
  it('empty states are compact', () => {
    const h = render('new', true)
    const empties = tags(h, (t) => t.includes('m-4'))
    expect(empties).toHaveLength(2)
    for (const e of empties) expect(e).toContain('py-8')
  })
  it('tile hover still shows under IDP', () => {
    const h = render('sample', true)
    const cards = tags(h, (t) => t.includes('group-hover:border-foreground/20'))
    expect(cards).toHaveLength(4)
    for (const c of cards) expect(c).toContain('idp:group-hover:border-foreground/20')
  })
})
