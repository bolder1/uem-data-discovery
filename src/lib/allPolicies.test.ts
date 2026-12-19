import { describe, expect, it } from 'vitest'
import { applyOverrides, type UnifiedPolicy } from './allPolicies'

const p = (id: string, enabled = true): UnifiedPolicy => ({
  id, name: id, description: '', type: 'Web', platforms: ['Windows'], assignedTo: ['All devices'], enabled,
  updatedAt: '2026-01-01T00:00:00', updatedBy: 'meera',
})

describe('applyOverrides', () => {
  const list = [p('a'), p('b', false), p('c')]
  it('leaves the list alone with no overrides', () => {
    expect(applyOverrides(list, { enabled: {}, removed: [] })).toEqual(list)
  })
  it('turns the named policies on or off and stamps the change', () => {
    const out = applyOverrides(list, { enabled: { a: { on: false, at: '2026-12-19T10:00:00', by: 'gautam' }, b: { on: true, at: '2026-12-19T10:00:00', by: 'gautam' } }, removed: [] })
    expect(out.map((x) => x.enabled)).toEqual([false, true, true])
    expect(out[0]).toMatchObject({ updatedAt: '2026-12-19T10:00:00', updatedBy: 'gautam' })
    expect(out[2]).toEqual(list[2])
  })
  it('drops removed policies and keeps the rest', () => {
    expect(applyOverrides(list, { enabled: {}, removed: ['b'] }).map((x) => x.id)).toEqual(['a', 'c'])
  })
})
