// The self-service portal's admin state, as pure functions over one saved object.
// Devices are not stored: they are UEM's Apple inventory, joined with the sync record the portal
// keeps per device. Requesters are therefore UEM users.
import { INVENTORY_NOW, inventory, isOffline } from '@/data/deviceInventory'
import type { AppRequest, Audience, AuditEntry, FormField, ManagedDevice, PortalConfig, PublishedVersion } from './types'
import { ADMIN_NAME, DEFAULT_CONFIG, INITIAL_VERSION, SAMPLE_AUDIT, SAMPLE_REQUESTS } from './sample-data'

export const PORTAL_KEY = 'uem.portal'
const VERSION = 1

export interface SyncRecord {
  syncedVersion: number
  lastSync: string
}

export interface PortalState {
  draft: PortalConfig
  versions: PublishedVersion[] // newest last
  syncs: Record<string, SyncRecord>
  requests: AppRequest[]
  audit: AuditEntry[]
}

const APPLE = new Set(['iOS', 'iPadOS', 'macOS'])
const appleInventory = () => inventory.filter((d) => APPLE.has(d.platform))

/** A small stable number per id: the seed's sync versions and audiences come from it. */
function hash(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** The portal's sample requests named devices like "d-mac-2"; point each at the matching UEM device. */
function seedDeviceId(sampleId: string): string {
  const m = /^d-(mac|ipad|iphone)-(\d+)$/.exec(sampleId)
  const platform = m?.[1] === 'mac' ? 'macOS' : m?.[1] === 'ipad' ? 'iPadOS' : 'iOS'
  const list = appleInventory().filter((d) => d.platform === platform && d.owner)
  const n = m ? Number(m[2]) - 1 : 0
  return (list[n] ?? appleInventory()[0]).id
}

export function seedPortal(): PortalState {
  return {
    draft: structuredClone(DEFAULT_CONFIG),
    versions: [
      { ...INITIAL_VERSION, version: 2, note: 'Initial portal setup', config: { ...structuredClone(DEFAULT_CONFIG), bookmarks: DEFAULT_CONFIG.bookmarks.slice(0, 5) } },
      structuredClone(INITIAL_VERSION),
    ],
    syncs: {},
    requests: SAMPLE_REQUESTS.map((r) => ({ ...r, deviceId: seedDeviceId(r.deviceId) })),
    audit: structuredClone(SAMPLE_AUDIT),
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'

/** Older or broken saves give the seed. Configs saved before a section existed get it filled in. */
export function loadPortal(raw: string | null): PortalState {
  try {
    const p: unknown = raw ? JSON.parse(raw) : null
    if (!isObj(p) || p.v !== VERSION || !isObj(p.state)) return seedPortal()
    const s = p.state as unknown as PortalState
    if (!isObj(s.draft) || !Array.isArray(s.versions) || s.versions.length === 0 || !Array.isArray(s.requests)) return seedPortal()
    const fill = (c: PortalConfig): PortalConfig => ({ ...c, sections: { ...DEFAULT_CONFIG.sections, ...c.sections } })
    return {
      draft: fill(s.draft),
      versions: s.versions.map((v) => ({ ...v, config: fill(v.config) })),
      syncs: isObj(s.syncs) ? s.syncs : {},
      requests: s.requests,
      audit: Array.isArray(s.audit) ? s.audit : [],
    }
  } catch {
    return seedPortal()
  }
}

export const serializePortal = (s: PortalState) => JSON.stringify({ v: VERSION, state: s })

export const latestVersion = (s: PortalState) => s.versions[s.versions.length - 1]

export const pendingApprovalCount = (s: Pick<PortalState, 'requests'>) => s.requests.filter((r) => r.status === 'pending').length

export function portalDevices(s: PortalState): ManagedDevice[] {
  const first = s.versions[0].version
  return appleInventory().map((d) => {
    const sync = s.syncs[d.id]
    const h = hash(d.id)
    const audience: Audience = h % 4 === 0 ? 'teacher' : 'student'
    return {
      id: d.id,
      name: d.name,
      model: d.model,
      platform: d.platform,
      osVersion: d.osVersion,
      user: d.owner?.name ?? 'Shared device',
      userEmail: d.owner?.email ?? '',
      audience,
      group: d.departmentName,
      // Seed: most devices are on the version before the first publish this session, some one behind.
      syncedVersion: sync?.syncedVersion ?? (h % 5 === 0 ? first : first + 1),
      // The inventory is dated to a fixed now; the portal reads ages against the clock, so shift it.
      lastSync: sync?.lastSync ?? new Date(Date.now() - (INVENTORY_NOW.getTime() - new Date(d.lastCheckIn).getTime())).toISOString(),
      online: !isOffline(d),
    }
  })
}

/** The device the admin preview shows for a platform and audience: the first one with an owner. */
export function demoDeviceId(devices: ManagedDevice[], platform: ManagedDevice['platform'], who: Audience): string {
  const onPlatform = devices.filter((d) => d.platform === platform)
  return (onPlatform.find((d) => d.audience === who && d.user !== 'Shared device') ?? onPlatform[0] ?? devices[0]).id
}

const entry = (action: string, who = ADMIN_NAME): AuditEntry => ({ id: crypto.randomUUID(), at: new Date().toISOString(), who, action })

export function publish(s: PortalState, note: string, who: string): PortalState {
  const v: PublishedVersion = {
    version: latestVersion(s).version + 1,
    publishedAt: new Date().toISOString(),
    publishedBy: who,
    config: structuredClone(s.draft),
    note: note || 'Portal settings updated',
  }
  return { ...s, versions: [...s.versions, v], audit: [entry(`Published version ${v.version}: ${v.note}`, who), ...s.audit] }
}

export function syncDevice(s: PortalState, deviceId: string): PortalState {
  return { ...s, syncs: { ...s.syncs, [deviceId]: { syncedVersion: latestVersion(s).version, lastSync: new Date().toISOString() } } }
}

export function submitRequest(
  s: PortalState,
  id: string,
  r: { appName: string; inCatalog: boolean; answers: AppRequest['answers']; fields: FormField[]; deviceId: string },
  /** Settings › Self-service portal › Approval required is off: approve on arrival. */
  opts?: { autoApprove?: boolean },
): PortalState {
  const device = portalDevices(s).find((d) => d.id === r.deviceId)
  const req: AppRequest = { id, appName: r.appName, inCatalog: r.inCatalog, answers: r.answers, fieldsSnapshot: r.fields, deviceId: r.deviceId, status: 'pending', createdAt: new Date().toISOString() }
  const next = { ...s, requests: [req, ...s.requests], audit: [entry(`Requested ${r.appName} (${id})`, device?.user ?? 'User'), ...s.audit] }
  return opts?.autoApprove ? decideRequest(next, id, 'approved', 'Approval is off in Settings', 'Settings') : next
}

/** Approve or deny once. A request that is already decided or withdrawn returns the state unchanged. */
export function decideRequest(s: PortalState, id: string, status: 'approved' | 'denied', note: string, who: string, opts?: { addToCatalog?: boolean }): PortalState {
  const r = s.requests.find((x) => x.id === id)
  if (!r || r.status !== 'pending') return s
  const device = portalDevices(s).find((d) => d.id === r.deviceId)
  const exists = s.draft.catalog.some((a) => a.name.toLowerCase() === r.appName.toLowerCase())
  const add = status === 'approved' && !!opts?.addToCatalog && !exists
  const draft = add
    ? {
        ...s.draft,
        catalog: [
          ...s.draft.catalog,
          { id: crypto.randomUUID(), name: r.appName, publisher: 'Added from a request', category: 'Other', version: '—', size: '—', description: `Requested by ${device?.user ?? 'a user'}.`, icon: '', tint: '#2563EB', platforms: [device?.platform ?? 'macOS'] },
        ],
      }
    : s.draft
  return {
    ...s,
    draft,
    requests: s.requests.map((x) => (x.id === id ? { ...x, status, adminNote: note || undefined, decidedAt: new Date().toISOString(), decidedBy: who, addedToCatalog: add || undefined } : x)),
    audit: [...(add ? [entry(`Added ${r.appName} to the catalog draft`, who)] : []), entry(`${status === 'approved' ? 'Approved' : 'Denied'} request ${id} (${r.appName})`, who), ...s.audit],
  }
}

export function withdrawRequest(s: PortalState, id: string, who: string): PortalState {
  const r = s.requests.find((x) => x.id === id)
  if (!r || r.status !== 'pending') return s
  return { ...s, requests: s.requests.filter((x) => x.id !== id), audit: [entry(`Withdrew request ${id} (${r.appName})`, who), ...s.audit] }
}

/** Most requested apps across all requests, for the Home widget. */
export function mostRequested(s: Pick<PortalState, 'requests'>, limit = 6): { label: string; count: number }[] {
  const m = new Map<string, number>()
  for (const r of s.requests) m.set(r.appName, (m.get(r.appName) ?? 0) + 1)
  return [...m].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit)
}
