// UEM revamp → Devices → Device groups. Smart groups are rules evaluated against
// the inventory every time (so the count is always live); static groups are a
// hand-picked list of device ids. Policies already target these by name
// (policyCatalog.deviceTargets, allPolicies.assignedTo), so the names must match.
import { useSyncExternalStore } from 'react'
import { deviceGroups as dirGroups, userGroups } from './directory'
import { deviceHealth, inventory, type DeviceHealth, type InventoryDevice } from './deviceInventory'

export type GroupType = 'Smart' | 'Static'
export type RuleField = 'os' | 'compliance' | 'tag' | 'department' | 'agent'
export type RuleOp = 'is' | 'is not'
export type RuleMatch = 'all' | 'any'

export interface GroupRule {
  field: RuleField
  op: RuleOp
  value: string
}

export interface DeviceGroupDef {
  id: string
  name: string
  description: string
  type: GroupType
  /** Smart groups: how rules combine. */
  match: RuleMatch
  rules: GroupRule[]
  /** Static groups: the picked device ids. */
  members: string[]
  createdAt: string
  createdBy: string
  /** Made in this session's create flow. */
  custom?: boolean
}

/* ── rule vocabulary ─────────────────────────────────────── */

export const TAGS = ['Remote', 'Leadership', 'Contractor', 'Shared kiosk'] as const

const leaders = new Set(userGroups.find((g) => g.id === 'ug-leaders')?.members ?? [])
const contractors = new Set(userGroups.find((g) => g.id === 'ug-contractors')?.members ?? [])

/** Tags an MDM would carry per device; derived from the directory so they stay deterministic. */
export function deviceTags(d: InventoryDevice): string[] {
  const tags: string[] = []
  if (d.buildingName === 'Remote') tags.push('Remote')
  if (d.userId && leaders.has(d.userId)) tags.push('Leadership')
  if (d.userId && contractors.has(d.userId)) tags.push('Contractor')
  if (!d.userId) tags.push('Shared kiosk')
  return tags
}

const healthStates: DeviceHealth[] = ['Compliant', 'At risk', 'Not compliant', 'Not checked in']

export const RULE_FIELDS: { field: RuleField; label: string; values: string[] }[] = [
  { field: 'os', label: 'OS', values: ['macOS', 'iOS', 'iPadOS', 'Windows', 'Android', 'Linux'] },
  { field: 'compliance', label: 'Compliance', values: healthStates },
  { field: 'tag', label: 'Tag', values: [...TAGS] },
  { field: 'department', label: 'Owner department', values: ['Engineering', 'Sales', 'Finance', 'HR', 'Operations', 'Support'] },
  { field: 'agent', label: 'miniOrange agent', values: ['Installed', 'Not installed'] },
]

export const fieldLabel = (f: RuleField) => RULE_FIELDS.find((r) => r.field === f)?.label ?? f

function fieldValue(d: InventoryDevice, field: RuleField): string[] {
  switch (field) {
    case 'os': return [d.platform]
    case 'compliance': return [deviceHealth(d)]
    case 'tag': return deviceTags(d)
    case 'department': return [d.departmentName]
    case 'agent': return [d.agentVersion ? 'Installed' : 'Not installed']
  }
}

/** Pure: does one device satisfy the rule set? An empty rule set matches nothing. */
export function deviceMatchesRules(d: InventoryDevice, rules: GroupRule[], match: RuleMatch): boolean {
  if (!rules.length) return false
  const test = (r: GroupRule) => {
    const has = fieldValue(d, r.field).includes(r.value)
    return r.op === 'is' ? has : !has
  }
  return match === 'all' ? rules.every(test) : rules.some(test)
}

/** Pure: the devices in a group, smart or static. */
export function evaluateGroup(
  g: Pick<DeviceGroupDef, 'type' | 'rules' | 'match' | 'members'>,
  devices: InventoryDevice[] = inventory,
): InventoryDevice[] {
  if (g.type === 'Static') {
    const picked = new Set(g.members)
    return devices.filter((d) => picked.has(d.id))
  }
  return devices.filter((d) => deviceMatchesRules(d, g.rules, g.match))
}

/** "OS is macOS · Compliance is Not compliant" — or "Any of: …" when rules are OR-ed. */
export function ruleSummary(g: Pick<DeviceGroupDef, 'type' | 'rules' | 'match' | 'members'>): string {
  if (g.type === 'Static') return `${g.members.length} picked by hand`
  if (!g.rules.length) return 'No rules yet'
  const parts = g.rules.map((r) => `${fieldLabel(r.field)} ${r.op} ${r.value}`)
  return g.match === 'any' && parts.length > 1 ? `Any of: ${parts.join(' · ')}` : parts.join(' · ')
}

/* ── seeded groups ───────────────────────────────────────── */

const pilot = dirGroups.find((g) => g.id === 'dg-pilot')?.members ?? []

export const seededDeviceGroups: DeviceGroupDef[] = [
  { id: 'dg-finance-laptops', name: 'Finance laptops', description: 'Macs used by the Finance team', type: 'Smart', match: 'all',
    rules: [{ field: 'department', op: 'is', value: 'Finance' }, { field: 'os', op: 'is', value: 'macOS' }], members: [], createdAt: '2026-08-12T09:30:00', createdBy: 'gautam' },
  { id: 'dg-eng-macs', name: 'Engineering Macs', description: 'Developer laptops', type: 'Smart', match: 'all',
    rules: [{ field: 'department', op: 'is', value: 'Engineering' }, { field: 'os', op: 'is', value: 'macOS' }], members: [], createdAt: '2026-07-03T11:00:00', createdBy: 'gautam' },
  { id: 'dg-remote', name: 'Remote workers', description: 'Devices of people who work from home', type: 'Smart', match: 'all',
    rules: [{ field: 'tag', op: 'is', value: 'Remote' }], members: [], createdAt: '2026-06-21T14:10:00', createdBy: 'meera' },
  { id: 'dg-leaders', name: 'Leadership devices', description: 'Phones, tablets and laptops of department heads', type: 'Smart', match: 'all',
    rules: [{ field: 'tag', op: 'is', value: 'Leadership' }], members: [], createdAt: '2026-06-21T14:25:00', createdBy: 'meera' },
  { id: 'dg-kiosks', name: 'Shared kiosks', description: 'Store iPads with no assigned user', type: 'Smart', match: 'all',
    rules: [{ field: 'tag', op: 'is', value: 'Shared kiosk' }], members: [], createdAt: '2026-05-30T10:00:00', createdBy: 'abhijeet' },
  { id: 'dg-pilot', name: 'Pilot devices', description: 'Try new policies here before rolling them out', type: 'Static', match: 'all',
    rules: [], members: pilot, createdAt: '2026-09-02T16:40:00', createdBy: 'gautam' },
  { id: 'dg-sales-iphones', name: 'Sales iPhones', description: 'Field sales phones', type: 'Smart', match: 'all',
    rules: [{ field: 'department', op: 'is', value: 'Sales' }, { field: 'os', op: 'is', value: 'iOS' }], members: [], createdAt: '2026-08-01T09:00:00', createdBy: 'gautam' },
  { id: 'dg-no-agent', name: 'Macs without the agent', description: 'Data protection can’t run here until the agent is installed', type: 'Smart', match: 'all',
    rules: [{ field: 'os', op: 'is', value: 'macOS' }, { field: 'agent', op: 'is', value: 'Not installed' }], members: [], createdAt: '2026-11-04T12:15:00', createdBy: 'meera' },
]

/* ── store (prototype memory only; gone on reload) ───────── */

let created: DeviceGroupDef[] = []
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

export function addDeviceGroup(g: DeviceGroupDef) {
  created = [{ ...g, custom: true }, ...created]
  listeners.forEach((l) => l())
}

/** Groups made in this session, newest first. */
export const useCreatedDeviceGroups = () => useSyncExternalStore(subscribe, () => created)

/** Every device group: made here first, then the seeded ones. */
export function useDeviceGroups(): DeviceGroupDef[] {
  const mine = useCreatedDeviceGroups()
  return [...mine, ...seededDeviceGroups]
}
