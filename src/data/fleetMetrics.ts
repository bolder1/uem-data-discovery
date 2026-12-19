// Fleet numbers for the Home dashboard, all derived from the device inventory so they agree with
// the Devices page. The enrollment trend is a modelled sample: the seed's enrollment dates are all
// older than the dashboard's ranges.
import { daysSinceCheckIn, deviceHealth, inventory, type InventoryDevice } from './deviceInventory'

export type MetricRange = '24h' | '7d' | '30d'

export interface Slice {
  label: string
  count: number
}

export interface FleetMetrics {
  total: number
  byOs: Slice[]
  enrollment: Slice[]
  ownership: Slice[]
  checkIn: { buckets: Slice[]; stale: number; staleDays: number }
  enrollTrend: { label: string; count: number }[]
  complianceRate: number
  health: Slice[]
  nonCompliant: InventoryDevice[]
  encryption: { on: number; off: number }
  osCurrency: { current: number; behind: number; byVersion: Slice[] }
  pendingUpdates: number
}

function countBy<T>(items: T[], key: (t: T) => string, order?: string[]): Slice[] {
  const m = new Map<string, number>()
  for (const t of items) m.set(key(t), (m.get(key(t)) ?? 0) + 1)
  const out = [...m].map(([label, count]) => ({ label, count }))
  return order ? out.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label)) : out.sort((a, b) => b.count - a.count)
}

/** A stable small number per index, so the trend looks the same on every visit. */
const wobble = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function trend(range: MetricRange): { label: string; count: number }[] {
  if (range === '24h') return Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, '0')}:00`, count: Math.round(wobble(h + 100) * 3) }))
  const days = range === '7d' ? 7 : 30
  return Array.from({ length: days }, (_, i) => ({ label: `Day ${i + 1}`, count: 1 + Math.round(wobble(i) * 6) }))
}

export function fleetMetrics(range: MetricRange, staleDays = 30, devices: InventoryDevice[] = inventory): FleetMetrics {
  const total = devices.length
  const health = devices.map(deviceHealth)
  const compliant = health.filter((h) => h === 'Compliant').length
  const days = devices.map(daysSinceCheckIn)

  const bucket = (d: number) => (d < 1 ? 'Today' : d < 7 ? 'This week' : d < staleDays ? 'This month' : `Over ${staleDays} days`)

  return {
    total,
    byOs: countBy(devices, (d) => d.platform, ['iOS', 'iPadOS', 'macOS']),
    enrollment: countBy(devices, (d) => d.enrollmentType),
    ownership: countBy(devices, (d) => d.ownership, ['Company owned', 'BYOD']),
    checkIn: {
      buckets: countBy(days, bucket, ['Today', 'This week', 'This month', `Over ${staleDays} days`]),
      stale: days.filter((d) => d >= staleDays).length,
      staleDays,
    },
    enrollTrend: trend(range),
    complianceRate: total ? Math.round((compliant / total) * 100) : 0,
    health: countBy(health, (h) => h, ['Compliant', 'At risk', 'Not compliant', 'Not checked in']),
    nonCompliant: devices.filter((_, i) => health[i] === 'Not compliant'),
    encryption: { on: devices.filter((d) => d.encrypted).length, off: devices.filter((d) => !d.encrypted).length },
    osCurrency: {
      current: devices.filter((d) => d.osCurrent).length,
      behind: devices.filter((d) => !d.osCurrent).length,
      byVersion: countBy(devices, (d) => `${d.platform} ${d.osVersion.split('.').slice(0, 1).join('.')}`).slice(0, 6),
    },
    pendingUpdates: devices.filter((d) => !d.osCurrent && daysSinceCheckIn(d) < staleDays).length,
  }
}
