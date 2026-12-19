import { describe, expect, it } from 'vitest'
import { loadDashboards, serializeDashboards } from './storage'

describe('dashboard storage', () => {
  it('gives the seeded Fleet overview with nothing stored', () => {
    const ds = loadDashboards(null)
    expect(ds).toHaveLength(1)
    expect(ds[0].name).toBe('Fleet overview')
  })
  it('gives the seed for unreadable JSON', () => {
    expect(loadDashboards('{bad')[0].name).toBe('Fleet overview')
  })
  it('gives the seed for another version', () => {
    expect(loadDashboards(JSON.stringify({ v: 0, dashboards: [] }))[0].name).toBe('Fleet overview')
  })
  it('drops widgets of unknown types, and columns left empty', () => {
    const raw = JSON.stringify({
      v: 1,
      dashboards: [
        {
          id: 'a',
          name: 'Mine',
          theme: 'default',
          range: '7d',
          rows: [{ id: 'r', columns: [{ id: 'c', span: 4, widgets: [{ id: 'w', type: 'retired-widget' }] }, { id: 'c2', span: 4, widgets: [{ id: 'w2', type: 'compliance-rate' }] }] }],
        },
      ],
    })
    const [d] = loadDashboards(raw)
    expect(d.name).toBe('Mine')
    expect(d.rows[0].columns.map((c) => c.id)).toEqual(['c2'])
  })
  it('round-trips', () => {
    const ds = loadDashboards(null)
    expect(loadDashboards(serializeDashboards(ds))).toEqual(ds)
  })
})
