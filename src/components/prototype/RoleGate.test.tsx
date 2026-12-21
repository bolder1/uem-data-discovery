import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Role } from '@/lib/roles'

const env = vi.hoisted(() => ({ role: null as Role | null }))
vi.mock('@/lib/roles', async (orig) => ({
  ...(await orig<typeof import('@/lib/roles')>()),
  get ROLE() { return env.role },
}))

const { RoleGate } = await import('./RoleGate')

function render(role: Role | null, path: string) {
  env.role = role
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><RoleGate><p>the page</p></RoleGate></MemoryRouter>)
}

describe('RoleGate', () => {
  it('shows the page when nothing redirects', () => expect(render('designer', '/home')).toContain('the page'))
  it('keeps a developer off pages outside onboarding', () => expect(render('developer', '/home')).not.toContain('the page'))
  it('lets a developer see onboarding', () => expect(render('developer', '/devices/enroll')).toContain('the page'))
  it('keeps the signed-out on the sign-in screen', () => {
    expect(render(null, '/home')).not.toContain('the page')
    expect(render(null, '/sign-in')).toContain('the page')
  })
})
