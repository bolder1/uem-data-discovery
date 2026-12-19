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
