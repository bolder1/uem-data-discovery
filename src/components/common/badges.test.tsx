import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppStatusBadge, ConnectionStatusBadge, ScanStatusBadge, StatusDot } from './badges'
import { StatusPill as AppsStatusPill } from '@/components/apps/forms'
import { StatusPill as FindingStatusPill } from '@/components/v2/tables'
import { ExposurePill } from '@/components/discovery/ScopeTable'
import { Badge } from '@/components/ui/badge'
import { idpOnly, withoutIdp } from '@/lib/classes.test-utils'

/** Classes of the outermost element (the pill itself). */
const outer = (el: ReactElement) =>
  (renderToStaticMarkup(el).match(/^<[^>]*\bclass="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter(Boolean)

const pills: [string, ReactElement][] = [
  ['ConnectionStatusBadge pill', <ConnectionStatusBadge status="connected" pill />],
  ['ScanStatusBadge pill', <ScanStatusBadge status="completed" pill />],
  ['AppStatusBadge', <AppStatusBadge status="published" />],
  ['apps StatusPill green', <AppsStatusPill tone="green">Active</AppsStatusPill>],
  ['finding StatusPill acknowledged', <FindingStatusPill status="acknowledged" />],
  ['finding StatusPill open', <FindingStatusPill status="open" />],
  ['ExposurePill public', <ExposurePill public />],
  ['ExposurePill private', <ExposurePill public={false} />],
]
const badges = (['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const).map(
  (v) => [`Badge ${v}`, <Badge variant={v}>x</Badge>] as [string, ReactElement],
)

describe('pills and badges — Current look is pinned', () => {
  it.each([...pills, ...badges])('%s', (_, el) => {
    expect(withoutIdp(outer(el))).toMatchSnapshot()
  })
})

describe('pills and badges — IDP look', () => {
  it.each(pills)('%s takes the IDP pill shape: 6px corners, no visible border', (_, el) => {
    expect(outer(el)).toEqual(expect.arrayContaining(['idp:rounded-md', 'idp:border-transparent']))
    expect(renderToStaticMarkup(el)).toMatch(/^<[^>]*data-slot="pill"/)
  })
  it('hides the status dot inside a pill under IDP', () => {
    expect(outer(<StatusDot />)).toContain('idp:in-data-[slot=pill]:hidden')
  })
  it('keeps inline status (no pill) out of the pill slot, so its dot stays', () => {
    expect(renderToStaticMarkup(<ConnectionStatusBadge status="connected" />)).not.toContain('data-slot="pill"')
  })
  it('gives Badge 6px corners and a grey secondary', () => {
    expect(outer(<Badge>x</Badge>)).toContain('idp:rounded-md')
    expect(idpOnly(outer(<Badge variant="secondary">x</Badge>))).toEqual(
      expect.arrayContaining(['idp:bg-accent', 'idp:text-muted-foreground']),
    )
  })
})
