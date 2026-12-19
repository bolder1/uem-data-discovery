import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

const look = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => look.idp }))
vi.mock('@/lib/allPolicies', async (orig) => ({ ...(await orig<typeof import('@/lib/allPolicies')>()), useAllPolicies: () => [] }))

const { CreatePolicy, StepActions } = await import('./CreatePolicy')
const page = () => renderToStaticMarkup(<MemoryRouter initialEntries={['/policies/new']}><CreatePolicy /></MemoryRouter>)
const actions = (step: number, ready = false) =>
  renderToStaticMarkup(<MemoryRouter><StepActions step={step} ready={ready} onBack={() => {}} onNext={() => {}} onCreate={() => {}} /></MemoryRouter>)

describe('Create policy — Current look is pinned', () => {
  it('first step', () => { look.idp = false; expect(page()).toMatchSnapshot() })
  it.each([0, 1, 3])('footer actions on step %i', (s) => { look.idp = false; expect(actions(s)).toMatchSnapshot() })
})

describe('Create policy — IDP look', () => {
  it('drops the card around the step header', () => {
    look.idp = true
    const h = page()
    const ol = h.indexOf('<ol')
    expect(h.lastIndexOf('data-slot="card"', ol)).toBe(-1)
  })
  it('never greys out Next, even on an unfinished step', () => {
    look.idp = true
    const h = actions(0, false)
    expect(h).toMatch(/>Next</)
    expect(h).not.toMatch(/ disabled(="")?[ >]/)
  })
  it('puts Cancel first, then Back (ghost) and Next', () => {
    look.idp = true
    const h = actions(1)
    expect(h.indexOf('Cancel')).toBeLessThan(h.indexOf('Back'))
    expect(h.indexOf('Back')).toBeLessThan(h.indexOf('Next'))
    expect(h).not.toMatch(/data-variant="outline"/)
  })
  it('finishes with Create policy and a tick', () => {
    look.idp = true
    expect(actions(3)).toMatch(/lucide-check[\s\S]*Create policy/)
  })
  it('leaves the Current markup exactly as pinned', () => {
    look.idp = false
    expect(page()).toMatchSnapshot()
  })
})
