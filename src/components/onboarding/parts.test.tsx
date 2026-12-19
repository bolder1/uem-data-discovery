import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import type { EnrollRequest } from '@/lib/onboarding'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))
const { RequestRow, SimulateButton } = await import('./parts')

const pending: EnrollRequest = { id: 'r1', device: 'DESKTOP-7F3K', os: 'Windows 11 Pro', user: 'rohit.nair', at: '2026-12-20T09:30:00Z', status: 'pending' }
const approved: EnrollRequest = { ...pending, id: 'r2', device: 'LAPTOP-Q9P2', status: 'approved', decidedAt: '2026-12-20T09:40:00Z' }
const row = (r: EnrollRequest, idp = false) => { env.idp = idp; return renderToStaticMarkup(<RequestRow r={r} />) }
const simulate = (idp = false) => { env.idp = idp; return renderToStaticMarkup(<SimulateButton onClick={() => {}}>a PC enters the key</SimulateButton>) }

describe('Request rows — Current look is pinned', () => {
  it('pending', () => expect(currentMarkup(row(pending))).toMatchSnapshot())
  it('approved', () => expect(currentMarkup(row(approved))).toMatchSnapshot())
  it('Prototype button', () => expect(currentMarkup(simulate())).toMatchSnapshot())
})

describe('Request rows — IDP look', () => {
  it('is a 52px row with quiet 13px meta', () => {
    const h = row(pending, true)
    expect(h).toMatch(/^<div class="[^"]*idp:min-h-13 idp:py-2/)
    expect(h.match(/idp:text-\[13px\] idp:text-text-tertiary/g)).toHaveLength(2)
  })
  it('makes Approve the outline button and Reject ghost, so the page keeps one solid button', () => {
    const h = row(pending, true)
    expect(h).toMatch(/data-variant="ghost"[^>]*>Reject</)
    expect(h).toMatch(/data-variant="outline"[^>]*>Approve</)
    expect(h).not.toContain('data-variant="default"')
  })
  it('gives the Prototype button the IDP corner', () => expect(simulate(true)).toContain('idp:rounded-md idp:text-[13px]'))
})
