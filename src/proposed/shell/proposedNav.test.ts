import { describe, expect, it } from 'vitest'
import { NAV, allRows, findRow } from './proposedNav'

describe('proposed rail model', () => {
  it('every row lives under /p', () => {
    for (const r of allRows()) expect(r.to === '/p' || r.to.startsWith('/p/')).toBe(true)
  })
  it('row ids are unique', () => {
    const ids = allRows().map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('has the sections from the spec, in order', () => {
    expect(NAV.map((s) => s.id)).toEqual([
      'top', 'devices', 'policies', 'apps', 'data', 'portal', 'automation', 'foot',
    ])
  })
  it('matches the longest prefix', () => {
    expect(findRow('/p/devices/abc')?.id).toBe('devices')
    expect(findRow('/p/devices/activity')?.id).toBe('device-activity')
    expect(findRow('/p')?.id).toBe('home')
    expect(findRow('/p/portal/approvals/r1')?.id).toBe('portal-approvals')
  })
  it('finds nothing outside Proposed', () => {
    expect(findRow('/devices')).toBeUndefined()
  })
})
