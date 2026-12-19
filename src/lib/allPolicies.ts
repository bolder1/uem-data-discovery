// UEM revamp → Policies → All policies (roadmap phase 2, "one spine").
// One row shape over every policy engine. Phase-2 plan: this starts as a *view*
// — rows link into each engine's existing editor — so nothing is rebuilt yet.
// Windows, Apple and scan policies come live from their stores; the engines
// this prototype doesn't have yet are seeded with names seen on the live console.
import { useSyncExternalStore } from 'react'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { useProfiles } from '@/store/ProfilesContext'
import { useDataDiscovery } from '@/store/DataDiscoveryContext'
import { deviceGroups } from '@/data/directory'

export const policyTypes = [
  'Device configuration', 'Device control', 'Data protection', 'Cloud access', 'Web', 'Email', 'Data scan',
] as const
export type PolicyType = (typeof policyTypes)[number]

export const platforms = ['Windows', 'macOS', 'iOS', 'Android', 'Cloud'] as const
export type Platform = (typeof platforms)[number]

export type UnifiedStatus = 'On' | 'Off' | 'Not assigned'

export interface UnifiedPolicy {
  id: string
  name: string
  description: string
  type: PolicyType
  platforms: Platform[]
  /** Group, user group or "All devices" names. Empty = not assigned. */
  assignedTo: string[]
  enabled: boolean
  updatedAt: string
  updatedBy: string
  /** The engine's own editor. Unset = that editor isn't in this prototype. */
  editTo?: string
  /** Which control it is (policyCatalog id), for overlap checks. */
  kind?: string
}

export const statusOf = (p: UnifiedPolicy): UnifiedStatus =>
  !p.enabled ? 'Off' : p.assignedTo.length ? 'On' : 'Not assigned'

const groupName = (id: string) => deviceGroups.find((g) => g.id === id)?.name ?? id

// Engines not in the prototype yet. Names follow the live console (Dec 2026 audit).
const seeded: UnifiedPolicy[] = [
  { id: 'and-byod', name: 'BYOD', description: 'BYOD device policies with sign-in restriction', type: 'Device configuration', platforms: ['Android'], assignedTo: ['BYOD-Demo'], enabled: true, updatedAt: '2026-11-20T09:00:00', updatedBy: 'gautam' },
  { id: 'and-company', name: 'Company_Owned_2026', description: 'Fully managed company phones', type: 'Device configuration', platforms: ['Android'], assignedTo: ['Company_owned_2026'], enabled: true, updatedAt: '2026-11-16T14:57:00', updatedBy: 'gautam' },
  { id: 'and-kiosk', name: 'SingleAppKiosk', description: 'Policy to configure single app kiosk', type: 'Device configuration', platforms: ['Android'], assignedTo: [], enabled: true, updatedAt: '2026-10-02T11:20:00', updatedBy: 'abhijeet' },
  { id: 'dlp-usb', kind: 'usb', name: 'Finance USB storage', description: 'Block USB storage except company drives', type: 'Device control', platforms: ['Windows', 'macOS'], assignedTo: ['Finance laptops', 'Engineering Macs'], enabled: true, updatedAt: '2026-12-10T10:30:00', updatedBy: 'gautam' },
  { id: 'dlp-bt', kind: 'bluetooth', name: 'Bluetooth file transfer', description: 'Block sending files over Bluetooth', type: 'Device control', platforms: ['Windows'], assignedTo: ['All devices'], enabled: true, updatedAt: '2026-11-28T08:10:00', updatedBy: 'gautam' },
  { id: 'dlp-clip', kind: 'clipboard', name: 'Clipboard to browser', description: 'Warn before pasting sensitive text into websites', type: 'Data protection', platforms: ['Windows', 'macOS'], assignedTo: ['Engineering Macs'], enabled: true, updatedAt: '2026-12-01T16:45:00', updatedBy: 'meera' },
  { id: 'dlp-print', kind: 'print', name: 'Sensitive print control', description: 'Log prints of documents with national IDs', type: 'Data protection', platforms: ['Windows', 'macOS'], assignedTo: ['All devices'], enabled: true, updatedAt: '2026-11-22T12:00:00', updatedBy: 'meera' },
  { id: 'dlp-shot', kind: 'screenshot', name: 'Screenshots of managed apps', description: 'Block screenshots in managed apps', type: 'Data protection', platforms: ['Windows', 'iOS', 'Android'], assignedTo: [], enabled: false, updatedAt: '2026-09-14T09:00:00', updatedBy: 'gautam' },
  { id: 'web-block', kind: 'web', name: 'Gambling and malware sites', description: 'Block risky site categories', type: 'Web', platforms: ['Windows', 'macOS'], assignedTo: ['All devices'], enabled: true, updatedAt: '2026-10-30T10:00:00', updatedBy: 'gautam' },
  { id: 'cloud-upload', kind: 'cloud-upload', name: 'Unsanctioned cloud uploads', description: 'Block uploads to personal storage apps', type: 'Cloud access', platforms: ['Cloud'], assignedTo: ['All users'], enabled: true, updatedAt: '2026-12-08T15:20:00', updatedBy: 'meera' },
  { id: 'cloud-access', name: 'Microsoft 365 from unmanaged devices', description: 'Read-only access when the device is not managed', type: 'Cloud access', platforms: ['Cloud'], assignedTo: ['All users'], enabled: true, updatedAt: '2026-11-19T11:05:00', updatedBy: 'meera' },
  { id: 'mail-pii', kind: 'mail', name: 'Outbound mail with customer PII', description: 'Quarantine external mail that carries customer PII', type: 'Email', platforms: ['Cloud'], assignedTo: ['All users'], enabled: true, updatedAt: '2026-12-03T09:40:00', updatedBy: 'meera' },
]

/* Policies made in the shared create flow (prototype memory only; gone on reload). */
let created: UnifiedPolicy[] = []
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

export function addPolicy(p: UnifiedPolicy) {
  created = [p, ...created]
  listeners.forEach((l) => l())
}

/* Turn on/off and delete from the list (prototype memory only), applied after every source is merged. */
export interface PolicyOverrides {
  enabled: Record<string, { on: boolean; at: string; by: string }>
  removed: string[]
}
let overrides: PolicyOverrides = { enabled: {}, removed: [] }
const changed = () => listeners.forEach((l) => l())

export function applyOverrides(list: UnifiedPolicy[], o: PolicyOverrides): UnifiedPolicy[] {
  return list
    .filter((x) => !o.removed.includes(x.id))
    .map((x) => {
      const e = o.enabled[x.id]
      return e ? { ...x, enabled: e.on, updatedAt: e.at, updatedBy: e.by } : x
    })
}

export function setPoliciesEnabled(ids: string[], on: boolean) {
  const at = new Date().toISOString()
  overrides = { ...overrides, enabled: { ...overrides.enabled, ...Object.fromEntries(ids.map((id) => [id, { on, at, by: 'gautam' }])) } }
  changed()
}

export function removePolicies(ids: string[]) {
  overrides = { ...overrides, removed: [...overrides.removed, ...ids] }
  created = created.filter((p) => !ids.includes(p.id))
  changed()
}

/** Every policy in the tenant, as one list. */
export function useAllPolicies(): UnifiedPolicy[] {
  const mine = useSyncExternalStore(subscribe, () => created)
  const o = useSyncExternalStore(subscribe, () => overrides)
  const { policies: windows } = useWindowsPolicies()
  const { configProfiles } = useProfiles()
  const { policies: scans } = useDataDiscovery()

  return applyOverrides([
    ...mine,
    ...windows.map<UnifiedPolicy>((p) => ({
      id: p.id, name: p.name, description: p.description, type: 'Device configuration', platforms: ['Windows'],
      assignedTo: p.groupIds.map(groupName), enabled: p.enabled, updatedAt: p.audit.at, updatedBy: p.audit.by,
      editTo: `/mdm/windows/policies/${p.id}`,
    })),
    ...configProfiles.map<UnifiedPolicy>((p) => ({
      id: p.id, name: p.name, description: p.description, type: 'Device configuration',
      platforms: [p.os === 'macos' ? 'macOS' : 'iOS'],
      assignedTo: p.allDevices ? ['All devices'] : p.includedTargets, enabled: true,
      updatedAt: p.updatedAt, updatedBy: 'gautam', editTo: `/mdm/apple/profiles/${p.id}`,
    })),
    ...scans.map<UnifiedPolicy>((p) => ({
      id: p.id, name: p.name, description: p.description ?? '', type: 'Data scan', platforms: ['Cloud'],
      assignedTo: p.scopeIds.length ? [`${p.scopeIds.length} storage ${p.scopeIds.length === 1 ? 'location' : 'locations'}`] : [],
      enabled: p.status, updatedAt: p.createdAt, updatedBy: p.createdBy, editTo: `/data-discovery/policies/${p.id}`,
    })),
    ...seeded,
  ], o).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
