import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { EmailStep, PassphraseStep } from './SignIn'

const render = (el: React.ReactElement) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>)
const solids = (h: string) => (h.match(/data-variant="default"/g) ?? []).length

describe('Sign in', () => {
  it('email step has one solid button and the copy', () => {
    const h = render(<EmailStep onSubmit={() => {}} />)
    expect(h).toContain('>Sign in<')
    expect(h).toContain('Work email')
    expect(h).toContain('>Continue<')
    expect(solids(h)).toBe(1)
    expect(h).not.toMatch(/log ?in/i)
    expect(h).not.toContain('This email has no access.')
  })
  it('email step shows the refusal', () =>
    expect(render(<EmailStep error onSubmit={() => {}} />)).toContain('This email has no access.'))
  it('email step explains blocked storage', () =>
    expect(render(<EmailStep error="storage" onSubmit={() => {}} />)).toContain('Sign-in needs browser storage. Allow it for this site.'))
  it('passphrase step', () => {
    const h = render(<PassphraseStep email="design@prototype.test" error onSubmit={() => {}} onBack={() => {}} />)
    expect(h).toContain('Designer access')
    expect(h).toContain('design@prototype.test')
    expect(h).toContain('type="password"')
    expect(h).toContain('Wrong passphrase.')
    expect(h).toContain('Use another email')
    expect(solids(h)).toBe(1)
  })
})
