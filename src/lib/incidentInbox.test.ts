import { describe, expect, it } from 'vitest'
import { incidentStatuses, seedIncidents, type Incident } from '@/data/incidents'
import { STATUS_ANY, STATUS_OPEN, STATUS_TABS, bulkActions, setIncidentStatus } from './incidentInbox'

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

describe('bulkActions', () => {
  const inc = (id: string, status: Incident['status']) => ({ ...seedIncidents[0], id, status })
  const shape = (sel: Incident[]) => bulkActions(sel).map((a) => `${a.label}:${a.ids.join(',')}`)
  it('offers only actions that change something, each counting only what it changes', () =>
    expect(shape([inc('a', 'New'), inc('b', 'Investigating')])).toEqual(['Start investigating:a', 'Mark resolved:a,b']))
  it('offers only Reopen when everything selected is resolved', () =>
    expect(shape([inc('a', 'Resolved'), inc('b', 'Resolved')])).toEqual(['Reopen:a,b']))
  it('mixes Reopen in for a mixed selection', () =>
    expect(shape([inc('a', 'Investigating'), inc('b', 'Resolved')])).toEqual(['Mark resolved:a', 'Reopen:b']))
  it('moves each action to its status', () =>
    expect(bulkActions([inc('a', 'New'), inc('b', 'Resolved')]).map((a) => a.status)).toEqual(['Investigating', 'Resolved', 'New']))
  it('offers nothing for an empty selection', () => expect(bulkActions([])).toEqual([]))
})
