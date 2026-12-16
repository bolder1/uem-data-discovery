// UEM revamp → Devices → Patches. Missing OS and app updates across the fleet,
// with the CVEs each one fixes. Apple OS counts come straight from the inventory
// (devices not on the latest release); app and Windows counts are seeded to sit
// plausibly inside the fleet. Deploy / schedule decisions live in a small store.
import { useSyncExternalStore } from 'react'
import { inventory } from './deviceInventory'

export type PatchSeverity = 'Critical' | 'High' | 'Medium' | 'Low'
export type PatchPlatform = 'macOS' | 'iOS' | 'iPadOS' | 'Windows'
export type PatchKind = 'OS update' | 'App update'
export type PatchState = 'Missing' | 'Scheduled' | 'Deploying'

export interface Patch {
  id: string
  name: string
  vendor: string
  kind: PatchKind
  severity: PatchSeverity
  cves: string[]
  platform: PatchPlatform
  devices: number
  released: string
  needsReboot: boolean
}

export const patchSeverities: PatchSeverity[] = ['Critical', 'High', 'Medium', 'Low']
export const patchPlatforms: PatchPlatform[] = ['macOS', 'iOS', 'iPadOS', 'Windows']

const behind = (p: PatchPlatform) => inventory.filter((d) => d.platform === p && !d.osCurrent).length
const onPlatform = (p: PatchPlatform) => inventory.filter((d) => d.platform === p).length
const share = (p: PatchPlatform, pct: number) => Math.max(1, Math.round(onPlatform(p) * pct))

export const patches: Patch[] = [
  { id: 'pt-macos-26-6-2', name: 'macOS Tahoe 26.6.2', vendor: 'Apple', kind: 'OS update', severity: 'Critical', cves: ['CVE-2026-43120', 'CVE-2026-43188', 'CVE-2026-43201'], platform: 'macOS', devices: behind('macOS'), released: '2026-11-10', needsReboot: true },
  { id: 'pt-ios-27-2', name: 'iOS 27.2', vendor: 'Apple', kind: 'OS update', severity: 'High', cves: ['CVE-2026-42977', 'CVE-2026-43015'], platform: 'iOS', devices: behind('iOS'), released: '2026-11-06', needsReboot: true },
  { id: 'pt-ipados-27-2', name: 'iPadOS 27.2', vendor: 'Apple', kind: 'OS update', severity: 'High', cves: ['CVE-2026-42977', 'CVE-2026-43015'], platform: 'iPadOS', devices: behind('iPadOS'), released: '2026-11-06', needsReboot: true },
  { id: 'pt-chrome-mac', name: 'Google Chrome 143.0.7499.62', vendor: 'Google', kind: 'App update', severity: 'Critical', cves: ['CVE-2026-13021', 'CVE-2026-13044'], platform: 'macOS', devices: share('macOS', 0.42), released: '2026-11-12', needsReboot: false },
  { id: 'pt-zoom-mac', name: 'Zoom Workplace 6.6.4', vendor: 'Zoom', kind: 'App update', severity: 'Medium', cves: ['CVE-2026-28810'], platform: 'macOS', devices: share('macOS', 0.18), released: '2026-11-03', needsReboot: false },
  { id: 'pt-office-mac', name: 'Microsoft 365 apps 16.103', vendor: 'Microsoft', kind: 'App update', severity: 'High', cves: ['CVE-2026-41007', 'CVE-2026-41012'], platform: 'macOS', devices: share('macOS', 0.27), released: '2026-11-11', needsReboot: false },
  { id: 'pt-slack-ios', name: 'Slack 26.11', vendor: 'Slack', kind: 'App update', severity: 'Low', cves: [], platform: 'iOS', devices: share('iOS', 0.09), released: '2026-11-08', needsReboot: false },
  { id: 'pt-win-kb5070311', name: '2026-11 cumulative update (KB5070311)', vendor: 'Microsoft', kind: 'OS update', severity: 'Critical', cves: ['CVE-2026-40210', 'CVE-2026-40233', 'CVE-2026-40251', 'CVE-2026-40266'], platform: 'Windows', devices: 47, released: '2026-11-11', needsReboot: true },
  { id: 'pt-win-defender', name: 'Defender platform 4.18.25100', vendor: 'Microsoft', kind: 'App update', severity: 'Medium', cves: ['CVE-2026-40302'], platform: 'Windows', devices: 19, released: '2026-11-05', needsReboot: false },
  { id: 'pt-win-edge', name: 'Microsoft Edge 143.0.3650.66', vendor: 'Microsoft', kind: 'App update', severity: 'High', cves: ['CVE-2026-13021'], platform: 'Windows', devices: 31, released: '2026-11-13', needsReboot: false },
]

/** This week vs last week, for the trend line on the summary card. */
export const patchedThisWeek = 214
export const patchedLastWeek = 202
/** Installed an update but not restarted yet. */
export const devicesPendingReboot = 23

/* ── deploy / schedule decisions (prototype memory only) ─── */

export interface PatchAction {
  state: Exclude<PatchState, 'Missing'>
  at: string
  by: string
  /** Scheduled: when it runs. */
  runAt?: string
}

let actions: Record<string, PatchAction> = {}
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

/** The next maintenance window: tonight at 22:00 local time. */
export function nextWindow(from = new Date()): string {
  const t = new Date(from)
  t.setHours(22, 0, 0, 0)
  if (t <= from) t.setDate(t.getDate() + 1)
  return t.toISOString()
}

export function deployPatch(id: string, by = 'gautam') {
  actions = { ...actions, [id]: { state: 'Deploying', at: new Date().toISOString(), by } }
  listeners.forEach((l) => l())
}

export function schedulePatch(id: string, by = 'gautam') {
  const at = new Date()
  actions = { ...actions, [id]: { state: 'Scheduled', at: at.toISOString(), by, runAt: nextWindow(at) } }
  listeners.forEach((l) => l())
}

/** Every patch with its latest decision applied. */
export function usePatches() {
  const made = useSyncExternalStore(subscribe, () => actions)
  return patches.map((p) => ({ ...p, state: (made[p.id]?.state ?? 'Missing') as PatchState, action: made[p.id] }))
}
