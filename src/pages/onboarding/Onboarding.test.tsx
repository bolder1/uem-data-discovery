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
const { IDP_CHOICE_OFF, IDP_CHOICE_ON } = await import('@/components/ui/look')

/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const answers = { protect: ['dlp' as const], platforms: ['windows' as const, 'macos' as const], priorities: [] }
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

/** The opening tags of every solid (default-variant) button. */
const solid = (h: string) => h.match(/<button[^>]*data-variant="default"[^>]*>/g) ?? []
/** A button's opening tag, found by its text. */
const button = (h: string, text: string) => h.match(new RegExp(`<button[^>]*>(?:(?!</button>).)*${text}`))?.[0].match(/^<button[^>]*>/)?.[0] ?? ''

describe('Welcome — IDP look', () => {
  it('gives the question the IDP title weight and a quiet "Pick any" line', () => {
    const h = render(<Welcome />, { idp: true })
    expect(h).toMatch(/<h1 class="[^"]*text-2xl[^"]*idp:font-bold[^"]*">What do you want to do first\?<\/h1>/)
    expect(h).toMatch(/<p class="[^"]*idp:text-text-tertiary[^"]*">Pick any<\/p>/)
  })
  it('keeps Continue as the one solid button', () => {
    const h = render(<Welcome />, { idp: true })
    expect(solid(h)).toHaveLength(1)
    expect(button(h, 'Continue')).toContain('data-variant="default"')
  })
})

describe('Signed out — IDP look', () => {
  it('uses the IDP title weight, a quiet description and one solid button (Sign in)', () => {
    const h = render(<SignedOut />, { idp: true })
    expect(h).toMatch(/<h1 class="[^"]*idp:font-bold[^"]*">You’re signed out<\/h1><p class="[^"]*idp:text-text-tertiary/)
    expect(solid(h)).toHaveLength(1)
    expect(button(h, 'Sign in<')).toContain('data-variant="default"')
  })
})

describe('Guided setup — IDP look', () => {
  it('before the download, Download is the one solid button and Continue is outline and disabled', () => {
    const h = setup(STATES.agent, { idp: true })
    expect(button(h, 'Download for Windows')).toContain('data-variant="default"')
    const next = button(h, 'Continue')
    expect(next).toContain('data-variant="outline"')
    expect(next).toMatch(/disabled=""/)
    expect(solid(h)).toHaveLength(1)
  })
  it('after the download, Download again is outline and Continue is the one solid button', () => {
    const h = setup(STATES.downloaded, { idp: true, step: 0 })
    expect(button(h, 'Download again')).toContain('data-variant="outline"')
    expect(button(h, 'Continue')).toContain('data-variant="default"')
    expect(solid(h)).toHaveLength(1)
  })
  it('keeps at most one solid button on every other step', () => {
    expect(solid(setup(STATES.token, { idp: true }))).toHaveLength(1)
    expect(solid(setup(STATES.token, { idp: true, step: 2 }))).toHaveLength(0)
    expect(solid(setup(STATES.approve, { idp: true }))).toHaveLength(0)
    expect(solid(setup(STATES.done, { idp: true }))).toHaveLength(1)
  })
  it('gives every step heading the IDP title weight and a quiet description', () => {
    const pages = [setup(STATES.agent, { idp: true }), setup(STATES.token, { idp: true }), setup(STATES.token, { idp: true, step: 2 }), setup(STATES.approve, { idp: true }), setup(STATES.done, { idp: true })]
    for (const h of pages) {
      expect(h).toMatch(/<h1 class="[^"]*idp:font-bold[^"]*">/)
      expect(h).toMatch(/<\/h1><p class="[^"]*idp:text-text-tertiary[^"]*">/)
    }
  })
  it('numbers the install steps with Stepper discs', () => {
    const discs = setup(STATES.token, { idp: true }).match(/<li class="flex gap-3"><span class="[^"]*">\d</g) ?? []
    expect(discs).toHaveLength(3)
    for (const d of discs) expect(d).toContain('idp:bg-gray-500 idp:text-white idp:text-[13px]')
  })
  it('marks a picked starter policy with the IDP selected look', () => {
    const h = setup(STATES.token, { idp: true, step: 2 })
    expect(h).toMatch(new RegExp(`aria-pressed="true" class="[^"]*${IDP_CHOICE_ON}`))
    expect(h).toMatch(new RegExp(`aria-pressed="false" class="[^"]*${IDP_CHOICE_OFF.replace('/', '\\/')}`))
  })
  it('marks "Downloaded" with a brand dot, not green (the done check is the only green)', () => {
    const h = setup(STATES.downloaded, { idp: true, step: 0 })
    expect(h).toMatch(/<span class="[^"]*bg-success-500[^"]*idp:bg-brand[^"]*"[^>]*><\/span>Downloaded/)
  })
  it('keeps the done check green', () => {
    expect(setup(STATES.done, { idp: true })).toMatch(/<svg[^>]*class="lucide lucide-circle-check [^"]*text-success-600/)
  })
})

describe('Welcome asks three questions (owner, 21 Dec 2026: fleet size removed)', () => {
  it('counts three steps and never asks how many devices', () => {
    const h = render(<Welcome />)
    expect(h).toContain('1 of 3')
    expect(h).not.toContain('How many devices')
  })
  it('guided setup offers the bulk package to everyone', () =>
    expect(setup(STATES.agent)).toContain('Rolling out to many PCs?'))
})

it('the agent step has no feature cards (owner, 21 Dec 2026)', () => {
  const h = setup(STATES.agent)
  expect(h).toContain('Get the miniOrange agent')
  expect(h).not.toContain('Sees the PC')
})
