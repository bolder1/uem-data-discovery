import { describe, expect, it } from 'vitest'
import { incidentStatuses, seedIncidents } from '@/data/incidents'
import { STATUS_ANY, STATUS_OPEN, STATUS_TABS, setIncidentStatus } from './incidentInbox'

describe('setIncidentStatus', () => {
  const [a, b, c] = seedIncidents
  const list = [a, b, c]
  it('changes only the listed incidents', () => {
    const out = setIncidentStatus(list, [a.id, c.id], 'Resolved')
    expect(out.map((i) => i.status)).toEqual(['Resolved', b.status, 'Resolved'])
    expect(out[1]).toBe(b)
  })
  it('leaves every other field alone', () => {
    const out = setIncidentStatus(list, [a.id], 'Investigating')
    expect(out[0]).toEqual({ ...a, status: 'Investigating' })
  })
  it('returns an equal list for no ids, without mutating the input', () => {
    const before = structuredClone(list)
    expect(setIncidentStatus(list, [], 'Resolved')).toEqual(list)
    setIncidentStatus(list, [a.id], 'Resolved')
    expect(list).toEqual(before)
  })
})

describe('STATUS_TABS', () => {
  it('uses the same values as the status dropdown, so ?status= links keep working', () =>
    expect(STATUS_TABS.map((t) => t.value)).toEqual([STATUS_OPEN, ...incidentStatuses, STATUS_ANY]))
  it('reads Open · New · Investigating · Resolved · All', () =>
    expect(STATUS_TABS.map((t) => t.label)).toEqual(['Open', 'New', 'Investigating', 'Resolved', 'All']))
  it('keeps the existing URL words', () => expect([STATUS_OPEN, STATUS_ANY]).toEqual(['open', 'any']))
})
