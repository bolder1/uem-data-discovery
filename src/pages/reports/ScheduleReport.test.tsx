import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'
import { WindowsPolicyProvider } from '@/store/WindowsPolicyContext'
import { ProfilesProvider } from '@/store/ProfilesContext'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'

// "First send" is counted from today: pin the clock to the day these snapshots were recorded.
vi.useFakeTimers({ toFake: ['Date'] })
vi.setSystemTime(new Date(2026, 11, 20, 12))

const env = vi.hoisted(() => ({ idp: false, empty: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useEmptyTenant: () => env.empty }))
// Stores here have no server snapshot; a static render reads the client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const { ScheduleReport } = await import('./ScheduleReport')

function html(url = '/reports/scheduled/new', { idp = false, empty = false } = {}) {
  Object.assign(env, { idp, empty })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}><WindowsPolicyProvider><ProfilesProvider><DataDiscoveryProvider><TooltipProvider><Routes><Route path="/reports/scheduled/new" element={<ScheduleReport />} /></Routes></TooltipProvider></DataDiscoveryProvider></ProfilesProvider></WindowsPolicyProvider></MemoryRouter>)
}

describe('ScheduleReport — Current look is pinned', () => {
  it('step 1, nothing chosen', () => expect(currentMarkup(html('/reports/scheduled/new'))).toMatchSnapshot())
  it('step 1, a report preset', () => expect(currentMarkup(html('/reports/scheduled/new?report=inventory'))).toMatchSnapshot())
})

/** A later step: the step is local state, so tests open it with the test-only initialStep. */
function at(step: number, { idp = false } = {}) {
  Object.assign(env, { idp, empty: false })
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/reports/scheduled/new?report=inventory']}><TooltipProvider><Routes>
      <Route path="/reports/scheduled/new" element={<ScheduleReport initialStep={step} />} />
    </Routes></TooltipProvider></MemoryRouter>)
}

describe('ScheduleReport — later steps pinned', () => {
  for (const step of [0, 2, 3]) it(`step ${step + 1}`, () => expect(currentMarkup(at(step))).toMatchSnapshot())
})

describe('ScheduleReport — IDP look', () => {
  it('shows the stepper without a card around it', () => {
    expect(currentMarkup(at(1))).toMatch(/data-slot="card" class="[^"]*px-6 py-4"/)
    expect(at(1, { idp: true })).not.toMatch(/data-slot="card" class="[^"]*px-6 py-4/)
  })
  it('marks report choices with the IDP choice style and focus ring', () => {
    const h = at(0, { idp: true })
    expect(h).toMatch(/aria-pressed="true" class="[^"]*idp:border-brand idp:bg-brand-50/)
    expect(h).toMatch(/aria-pressed="false" class="[^"]*idp:hover:border-foreground\/20/)
    expect(h).toContain('idp:focus-visible:ring-4')
  })
  it('flattens the step cards and uses the IDP selected tint on the segmented choices', () => {
    const h = at(1, { idp: true })
    expect(h).toMatch(/data-slot="card" class="[^"]*max-w-3xl[^"]*idp:shadow-none/)
    expect(h).toMatch(/aria-checked="true" class="[^"]*idp:bg-brand-50 idp:text-brand-700/)
  })
  it('gives suggested recipients the pill shape', () => {
    expect(at(2, { idp: true })).toMatch(/data-slot="pill"[^>]*class="[^"]*idp:rounded-md/)
  })
  it('puts no solid button in any step (the footer holds the one)', () => {
    for (const step of [0, 1, 2, 3]) expect(at(step, { idp: true })).not.toContain('data-variant="default"')
  })
})
