import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { seedFindings } from '@/data/findings'
import { seedConfigurations } from '@/data/configurations'
import { FindingsTable, ScopeTable, StatusPill } from './tables'

const wrap = (el: React.ReactElement) =>
  renderToStaticMarkup(<MemoryRouter><DataDiscoveryProvider><TooltipProvider>{el}</TooltipProvider></DataDiscoveryProvider></MemoryRouter>)

/** Two findings, the second acknowledged (the seed has none). */
const findings = [seedFindings[0], { ...seedFindings[1], status: 'acknowledged' as const }]
const cfg = seedConfigurations[0]
const scopes = wrap(<ScopeTable rows={cfg.scopes.slice(0, 1).map((scope) => ({ scope, configName: cfg.name }))} noun="buckets" findingCount={() => 3} />)
const table = wrap(<FindingsTable findings={findings} />)
const headRow = (h: string) => h.match(/<thead[^>]*><tr[^>]*>/)?.[0] ?? ''

describe('Data tables — Current look is pinned', () => {
  it('findings table', () => expect(currentMarkup(table)).toMatchSnapshot())
  it('scope table', () => expect(currentMarkup(scopes)).toMatchSnapshot())
})

describe('Data tables — IDP look', () => {
  it('lets the IDP header band show through the grey header row', () => {
    for (const h of [table, scopes]) expect(headRow(h)).toContain('idp:bg-muted idp:hover:bg-muted')
  })
  it('draws Acknowledged as a brand pill, not green', () => {
    const pill = renderToStaticMarkup(<StatusPill status="acknowledged" />)
    expect(pill).toMatch(/^<span data-slot="pill" class="[^"]*bg-success-50[^"]*idp:bg-brand-50 idp:text-brand-700/)
  })
})
