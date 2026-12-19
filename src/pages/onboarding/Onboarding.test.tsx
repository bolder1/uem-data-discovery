import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { INITIAL, type OnboardingState } from '@/lib/onboarding'

const env = vi.hoisted(() => ({ idp: false, variant: 'a' as 'a' | 'b', state: null as unknown as OnboardingState }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
// The onboarding and setup stores have no server snapshot; a static render reads their client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))
vi.mock('@/lib/useOnboarding', async (orig) => ({ ...(await orig<typeof import('@/lib/useOnboarding')>()), useOnboarding: () => env.state }))
vi.mock('@/lib/designVariant', async (orig) => ({ ...(await orig<typeof import('@/lib/designVariant')>()), useOnboardingVariant: () => [env.variant, () => {}] }))

const { Welcome } = await import('./Welcome')
const { GuidedSetup } = await import('./GuidedSetup')
const { SignedOut } = await import('./SignedOut')

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const answers = { protect: ['dlp' as const], platforms: ['windows' as const, 'macos' as const], fleet: 'small' as const, priorities: [] }
const request = { id: 'r1', device: 'DESKTOP-7F3K', os: 'Windows 11 Pro', user: 'rohit.nair', at: '2026-12-20T09:30:00Z' }
const STATES = {
  agent: { ...INITIAL, welcome: 'answered', answers },
  downloaded: { ...INITIAL, welcome: 'answered', answers, agentDownloaded: true },
  token: { ...INITIAL, welcome: 'answered', answers, agentDownloaded: true, template: 't-pii-uploads' },
  approve: { ...INITIAL, welcome: 'answered', answers, agentDownloaded: true, tokenCopied: true, requests: [{ ...request, status: 'pending' }] },
  done: {
    ...INITIAL, welcome: 'answered', answers, agentDownloaded: true, tokenCopied: true, template: 't-pii-uploads',
    requests: [{ ...request, status: 'approved', decidedAt: '2026-12-20T09:40:00Z' }],
  },
} satisfies Record<string, OnboardingState>

function render(el: React.ReactElement, { idp = false, variant = 'a' as 'a' | 'b', state = STATES.agent as OnboardingState } = {}) {
  env.idp = idp
  env.variant = variant
  env.state = state
  return renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>)
}
/** Guided setup at a state; `step` opens a step the state alone wouldn't (the agent step after a download, the connect step). */
const setup = (state: OnboardingState, { idp = false, step }: { idp?: boolean; step?: number } = {}) =>
  render(<GuidedSetup initialStep={step} />, { state, idp })

describe('Onboarding — Current look is pinned', () => {
  it('Welcome, question 1, option A', () => expect(currentMarkup(render(<Welcome />))).toMatchSnapshot())
  it('Welcome, question 1, option B', () => expect(currentMarkup(render(<Welcome />, { variant: 'b' }))).toMatchSnapshot())
  it('Guided setup, agent, not downloaded', () => expect(currentMarkup(setup(STATES.agent))).toMatchSnapshot())
  it('Guided setup, agent, downloaded', () => expect(currentMarkup(setup(STATES.downloaded, { step: 0 }))).toMatchSnapshot())
  it('Guided setup, install it', () => expect(currentMarkup(setup(STATES.token))).toMatchSnapshot())
  it('Guided setup, connect, a starter policy picked', () => expect(currentMarkup(setup(STATES.token, { step: 2 }))).toMatchSnapshot())
  it('Guided setup, approve', () => expect(currentMarkup(setup(STATES.approve))).toMatchSnapshot())
  it('Guided setup, done', () => expect(currentMarkup(setup(STATES.done))).toMatchSnapshot())
  it('Signed out', () => expect(currentMarkup(render(<SignedOut />))).toMatchSnapshot())
})
