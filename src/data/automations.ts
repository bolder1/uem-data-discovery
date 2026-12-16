// UEM revamp → Policies → Automations. Rules that act on events (research P2:
// Hexnode automations and rings, Scalefusion workflows). "When → If → Then",
// readable as one sentence. Prototype memory only.
import { useSyncExternalStore } from 'react'

export const triggers = [
  { id: 'noncompliant', label: 'A device becomes non-compliant' },
  { id: 'inactive', label: 'A device has not checked in for 14 days' },
  { id: 'incident-critical', label: 'A critical incident is opened' },
  { id: 'new-app', label: 'A new cloud app is seen' },
  { id: 'enrolled', label: 'A device enrolls' },
] as const

export const actions = [
  { id: 'notify', label: 'Notify the device owner', risky: false },
  { id: 'ticket', label: 'Open a ServiceNow ticket', risky: false },
  { id: 'group', label: 'Add the device to a group', risky: false },
  { id: 'restrict', label: 'Block access to company apps until fixed', risky: true },
  { id: 'lock', label: 'Lock the device', risky: true },
  { id: 'slack', label: 'Post to the #security Slack channel', risky: false },
] as const

export type TriggerId = (typeof triggers)[number]['id']
export type ActionId = (typeof actions)[number]['id']

export interface Automation {
  id: string
  name: string
  trigger: TriggerId
  condition?: string
  actions: ActionId[]
  enabled: boolean
  runs7d: number
  lastRun?: string
  by: string
}

const seed: Automation[] = [
  { id: 'a1', name: 'Fix non-compliant laptops', trigger: 'noncompliant', condition: 'Platform is Windows or macOS', actions: ['notify', 'restrict'], enabled: true, runs7d: 18, lastRun: '2026-12-16T06:10:00Z', by: 'ravi' },
  { id: 'a2', name: 'Chase silent devices', trigger: 'inactive', actions: ['notify', 'ticket'], enabled: true, runs7d: 6, lastRun: '2026-12-15T22:00:00Z', by: 'ravi' },
  { id: 'a3', name: 'Escalate critical incidents', trigger: 'incident-critical', actions: ['slack', 'ticket'], enabled: true, runs7d: 2, lastRun: '2026-12-16T05:41:00Z', by: 'meera' },
  { id: 'a4', name: 'New cloud app review', trigger: 'new-app', actions: ['slack'], enabled: false, runs7d: 0, by: 'meera' },
  { id: 'a5', name: 'Welcome new devices', trigger: 'enrolled', condition: 'Owner department is Finance', actions: ['group'], enabled: true, runs7d: 4, lastRun: '2026-12-14T09:30:00Z', by: 'gautam' },
]

/** Rollout rings: a change reaches Pilot first, then widens if nothing breaks. */
export const rings = [
  { name: 'Pilot', group: 'Pilot devices', devices: 40, waitDays: 0 },
  { name: 'Early', group: 'Engineering Macs', devices: 64, waitDays: 2 },
  { name: 'Broad', group: 'All devices', devices: 431, waitDays: 5 },
]
export const rollingOut = { policy: 'Update rings – Pilot', ring: 1, startedAt: '2026-12-14T08:00:00Z', failed: 0 }

let list = seed
let lastChange: { id: string; at: string; by: string; text: string } | undefined
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
const emit = () => listeners.forEach((l) => l())

export function useAutomations() {
  return useSyncExternalStore(subscribe, () => list)
}
export function useLastAutomationChange() {
  return useSyncExternalStore(subscribe, () => lastChange)
}
export function setAutomationEnabled(id: string, enabled: boolean, by = 'gautam') {
  list = list.map((a) => (a.id === id ? { ...a, enabled } : a))
  const a = list.find((x) => x.id === id)!
  lastChange = { id, at: new Date().toISOString(), by, text: `${a.name} is now ${enabled ? 'on' : 'off'}.` }
  emit()
}
export function addAutomation(a: Omit<Automation, 'id' | 'runs7d' | 'by'>, by = 'gautam') {
  const id = `a-${Date.now().toString(36)}`
  list = [{ ...a, id, runs7d: 0, by }, ...list]
  lastChange = { id, at: new Date().toISOString(), by, text: `${a.name} was created${a.enabled ? ' and is on' : ''}.` }
  emit()
  return id
}

export const triggerLabel = (id: TriggerId) => triggers.find((t) => t.id === id)!.label
export const actionLabel = (id: ActionId) => actions.find((t) => t.id === id)!.label
