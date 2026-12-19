import { describe, expect, it } from 'vitest'
import { applyLook, effectiveLook } from './look'

/** The two DOM calls applyLook makes, recorded on a plain map (tests run in node, no DOM). */
function fakeRoot() {
  const attrs = new Map<string, string>()
  return {
    attrs,
    setAttribute: (k: string, v: string) => { attrs.set(k, v) },
    removeAttribute: (k: string) => { attrs.delete(k) },
  }
}

describe('effectiveLook', () => {
  it('shows the IDP look with the Proposed nav', () => {
    expect(effectiveLook('idp', 'proposed')).toBe('idp')
  })
  it('always shows the current look with the Current nav', () => {
    expect(effectiveLook('idp', 'current')).toBe('current')
  })
  it('keeps the current look when it is picked', () => {
    expect(effectiveLook('current', 'proposed')).toBe('current')
  })
})

describe('applyLook', () => {
  it('marks the root for IDP, and clears the mark for Current', () => {
    const root = fakeRoot()
    applyLook(root, 'idp')
    expect(root.attrs.get('data-look')).toBe('idp')
    applyLook(root, 'current')
    expect(root.attrs.has('data-look')).toBe(false)
  })
})

describe('isIdp', () => {
  it('is true only for the IDP look with the Proposed nav', async () => {
    const { isIdp } = await import('./look')
    expect(isIdp('idp', 'proposed')).toBe(true)
    expect(isIdp('idp', 'current')).toBe(false)
    expect(isIdp('current', 'proposed')).toBe(false)
  })
})
