import { describe, expect, it } from 'vitest'
import { consoleHref, consoleTo, versionOfPath } from './consoleVersion'

describe('consoleHref', () => {
  it('leaves Today paths unchanged', () => {
    expect(consoleHref('today', '/devices')).toBe('/devices')
  })
  it('prefixes Proposed paths with /p', () => {
    expect(consoleHref('proposed', '/devices')).toBe('/p/devices')
  })
  it('never double-prefixes', () => {
    expect(consoleHref('proposed', '/p/devices')).toBe('/p/devices')
    expect(consoleHref('proposed', '/p')).toBe('/p')
  })
  it('leaves external and relative links alone', () => {
    expect(consoleHref('proposed', 'https://x')).toBe('https://x')
    expect(consoleHref('proposed', 'settings')).toBe('settings')
  })
  it('maps the root to the Proposed home', () => {
    expect(consoleHref('proposed', '/')).toBe('/p')
  })
})

describe('versionOfPath', () => {
  it('reads /p and /p/... as proposed', () => {
    expect(versionOfPath('/p')).toBe('proposed')
    expect(versionOfPath('/p/devices')).toBe('proposed')
  })
  it('reads anything else as today', () => {
    expect(versionOfPath('/policies')).toBe('today')
    expect(versionOfPath('/pdf')).toBe('today')
    expect(versionOfPath('/')).toBe('today')
  })
})

describe('consoleTo (router targets)', () => {
  it('prefixes string targets in Proposed', () => {
    expect(consoleTo('proposed', '/devices?os=macos')).toBe('/p/devices?os=macos')
  })
  it('prefixes object targets by pathname, keeping search and hash', () => {
    expect(consoleTo('proposed', { pathname: '/devices', search: '?a=1' })).toEqual({ pathname: '/p/devices', search: '?a=1' })
  })
  it('passes relative targets and Today targets through', () => {
    expect(consoleTo('proposed', '../x')).toBe('../x')
    expect(consoleTo('today', { pathname: '/devices' })).toEqual({ pathname: '/devices' })
    expect(consoleTo('proposed', { search: '?q=1' })).toEqual({ search: '?q=1' })
  })
})
