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
