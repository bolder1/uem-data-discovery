import { describe, expect, it } from 'vitest'
import { looks, pinsFor, readStored } from './designVariant'

describe('Developer pins', () => {
  it('pins nothing without a role or for a designer', () => {
    expect(pinsFor(null)).toEqual({})
    expect(pinsFor('designer')).toEqual({})
  })
  it('pins a developer to proposed, idp and empty', () =>
    expect(pinsFor('developer')).toEqual({ 'uem-nav-design': 'proposed', 'uem-look': 'idp', 'uem-tenant-data': 'empty' }))
  it('a pin wins over storage', () => expect(readStored('current', looks, 'current', 'idp')).toBe('idp'))
  it('storage still works unpinned', () => {
    expect(readStored('idp', looks, 'current')).toBe('idp')
    expect(readStored('bogus', looks, 'current')).toBe('current')
    expect(readStored(null, looks, 'current')).toBe('current')
  })
})
