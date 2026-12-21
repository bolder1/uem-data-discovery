import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  gateRedirect, isDevPath, logAttempt, needsLock, passphraseMatches, readLog, resolveRole, roleForEmail, rolesFor, signIn,
} from './roles'

function memoryStorage() {
  const m = new Map<string, string>()
  return {
    map: m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('roleForEmail', () => {
  it('maps the seed emails', () => {
    expect(roleForEmail('design@prototype.test')).toBe('designer')
    expect(roleForEmail('dev@prototype.test')).toBe('developer')
  })
  it('trims and ignores case', () => expect(roleForEmail('  Dev@Prototype.TEST ')).toBe('developer'))
  it('refuses others', () => expect(roleForEmail('someone@else.com')).toBeNull())
})

describe('lock and resolve', () => {
  it('offers a designer both views and a developer only its own', () => {
    expect(rolesFor('designer')).toEqual(['designer', 'developer'])
    expect(rolesFor('developer')).toEqual(['developer'])
  })
  it('locks designer unless a designer signed in', () => {
    expect(needsLock(null, 'designer')).toBe(true)
    expect(needsLock('designer', 'designer')).toBe(false)
    expect(needsLock(null, 'developer')).toBe(false)
  })
  it('keeps a stored view only when allowed', () => {
    expect(resolveRole('designer', 'developer')).toBe('developer')
    expect(resolveRole('designer', null)).toBe('designer')
    expect(resolveRole('developer', 'designer')).toBe('developer')
    expect(resolveRole(null, 'designer')).toBeNull()
  })
})

describe('isDevPath', () => {
  it.each(['/welcome', '/welcome/setup', '/signed-out', '/getting-started', '/devices', '/devices/enroll', '/DEVICES/Enroll/'])(
    'allows %s', (p) => expect(isDevPath(p)).toBe(true))
  it.each(['/', '/home', '/devices/abc', '/devices/activity', '/p', '/p/getting-started', '/policies/new', '/welcome/other'])(
    'refuses %s', (p) => expect(isDevPath(p)).toBe(false))
})

describe('gateRedirect', () => {
  it('sends anyone signed out to sign-in', () => expect(gateRedirect(null, '/home')).toBe('/sign-in'))
  it('lets the signed-out see sign-in', () => expect(gateRedirect(null, '/sign-in')).toBeNull())
  it('moves a signed-in user off sign-in', () => {
    expect(gateRedirect('designer', '/sign-in')).toBe('/')
    expect(gateRedirect('developer', '/sign-in')).toBe('/getting-started')
  })
  it('keeps a developer inside onboarding', () => {
    for (const p of ['/', '/home', '/devices/abc', '/p/portal', '/policies/new']) expect(gateRedirect('developer', p)).toBe('/getting-started')
    expect(gateRedirect('developer', '/devices/enroll')).toBeNull()
  })
  it('never redirects a designer', () => expect(gateRedirect('designer', '/policies/new')).toBeNull())
})

describe('storage', () => {
  it('logs attempts newest first, capped at 200', () => {
    vi.stubGlobal('localStorage', memoryStorage())
    for (let i = 0; i < 201; i++) logAttempt({ email: `u${i}@x`, passed: false })
    const log = readLog()
    expect(log).toHaveLength(200)
    expect(log[0].email).toBe('u200@x')
  })
  it('reads an empty log when storage throws', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') } })
    expect(readLog()).toEqual([])
  })
  it('signIn writes email and role, then reloads', () => {
    const store = memoryStorage()
    const reload = vi.fn()
    vi.stubGlobal('localStorage', store)
    vi.stubGlobal('location', { reload })
    signIn(' Dev@prototype.test', 'developer')
    expect(store.map.get('uem-role-email')).toBe('dev@prototype.test')
    expect(store.map.get('uem-role')).toBe('developer')
    expect(reload).toHaveBeenCalledOnce()
  })
  it('signIn reports a failure and stays put when storage is blocked', () => {
    const reload = vi.fn()
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => { throw new Error('blocked') },
      removeItem: () => {},
    })
    vi.stubGlobal('location', { reload })
    expect(signIn('dev@prototype.test', 'developer')).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})

it('checks the passphrase exactly', () => {
  expect(passphraseMatches('Forgotpass@1')).toBe(true)
  expect(passphraseMatches('forgotpass@1')).toBe(false)
})
