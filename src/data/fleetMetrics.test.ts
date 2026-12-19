import { describe, expect, it } from 'vitest'
import { deviceHealth, inventory } from './deviceInventory'
import { fleetMetrics } from './fleetMetrics'

describe('fleetMetrics', () => {
  const m = fleetMetrics('7d')

  it('counts every device once by OS', () => {
    expect(m.byOs.reduce((n, x) => n + x.count, 0)).toBe(inventory.length)
  })
  it('lists exactly the devices the Devices page calls Not compliant', () => {
    expect(m.nonCompliant).toHaveLength(inventory.filter((d) => deviceHealth(d) === 'Not compliant').length)
  })
  it('gives a compliance rate between 0 and 100', () => {
    expect(m.complianceRate).toBeGreaterThanOrEqual(0)
    expect(m.complianceRate).toBeLessThanOrEqual(100)
  })
  it('counts fewer stale devices as the stale threshold rises', () => {
    expect(fleetMetrics('7d', 60).checkIn.stale).toBeLessThanOrEqual(fleetMetrics('7d', 14).checkIn.stale)
  })
  it('splits check-ins into buckets that add up to the fleet', () => {
    expect(m.checkIn.buckets.reduce((n, b) => n + b.count, 0)).toBe(inventory.length)
  })
  it('has one trend point per day of the range', () => {
    expect(fleetMetrics('7d').enrollTrend).toHaveLength(7)
    expect(fleetMetrics('30d').enrollTrend).toHaveLength(30)
    expect(fleetMetrics('24h').enrollTrend).toHaveLength(24)
  })
  it('counts encryption across the whole fleet', () => {
    expect(m.encryption.on + m.encryption.off).toBe(inventory.length)
  })
})
