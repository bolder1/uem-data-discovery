import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Role } from '@/lib/roles'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { proposedNav, settingsGroup } from './proposedNavData'
import { devNav, panelSections } from './devChrome'

const env = vi.hoisted(() => ({ role: null as Role | null }))
vi.mock('@/lib/roles', async (orig) => ({
  ...(await orig<typeof import('@/lib/roles')>()),
  get ROLE() { return env.role },
}))
// Stores here have no server snapshot; a static render reads the client snapshot instead.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }))

const { Topbar } = await import('./Topbar')
const { ProposedNav } = await import('./ProposedNav')

const links = (groups: ReturnType<typeof devNav>) =>
  groups.flatMap((g) => [g.to, ...(g.children ?? []).map((c) => c.to)]).filter(Boolean)

function render(role: Role | null, el: React.ReactElement) {
  env.role = role
  return renderToStaticMarkup(<MemoryRouter initialEntries={['/getting-started']}><DataDiscoveryProvider>{el}</DataDiscoveryProvider></MemoryRouter>)
}

describe('Developer chrome', () => {
  it('devNav keeps only onboarding links', () =>
    expect(links(devNav([...proposedNav, settingsGroup]))).toEqual(['/devices', '/devices/enroll', '/getting-started']))

  it('the settings panel: none signed out, everything for a designer, onboarding only for a developer', () => {
    expect(panelSections(null)).toEqual([])
    expect(panelSections('designer')).toEqual(['product', 'onboarding'])
    expect(panelSections('developer')).toEqual(['onboarding'])
  })

  it('a developer sidebar lists only onboarding pages', () => {
    const h = render('developer', <ProposedNav />)
    expect(h).toContain('Devices')
    expect(h).toContain('Getting started')
    expect(h).not.toContain('>Home<')
    expect(h).not.toContain('Incidents')
    expect(h).not.toContain('Organization')
  })

  it('a designer sidebar is unchanged', () => {
    const h = render('designer', <ProposedNav />)
    expect(h).toContain('Incidents')
    expect(h).toContain('Organization')
  })

  it('a developer top bar has no search, bell, console switch or reporting', () => {
    const h = render('developer', <Topbar />)
    expect(h).not.toContain('Search data sources')
    expect(h).not.toContain('aria-label="Notifications"')
    expect(h).not.toContain('Reporting')
  })

  it('a designer top bar keeps search and the bell', () => {
    const h = render('designer', <Topbar />)
    expect(h).toContain('Search data sources')
    expect(h).toContain('aria-label="Notifications"')
  })
})
