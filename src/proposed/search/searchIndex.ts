// Ctrl+K: one flat list of places, devices, policies and (once Settings registers them) settings.
import { allRows } from '../shell/proposedNav'

export type SearchKind = 'page' | 'setting' | 'device' | 'policy'

export interface SearchItem {
  id: string
  kind: SearchKind
  label: string
  hint?: string
  /** Extra text matched but not shown, e.g. a serial number. */
  terms?: string
  to: string
}

export interface SearchData {
  devices: { id: string; name: string; serial: string }[]
  windowsPolicies: { id: string; name: string }[]
  appleProfiles: { id: string; name: string }[]
}

const sources = new Set<() => SearchItem[]>()

/** Adds items from elsewhere (Settings). Returns the way to take them out again. */
export function registerSearchSource(source: () => SearchItem[]): () => void {
  sources.add(source)
  return () => {
    sources.delete(source)
  }
}

export function buildIndex(data: SearchData): SearchItem[] {
  return [
    ...allRows().map((r): SearchItem => ({ id: `page:${r.id}`, kind: 'page', label: r.label, to: r.to })),
    ...[...sources].flatMap((s) => s()),
    ...data.devices.map((d): SearchItem => ({
      id: `device:${d.id}`,
      kind: 'device',
      label: d.name,
      hint: d.serial,
      terms: d.serial,
      to: `/p/devices/${d.id}`,
    })),
    ...data.windowsPolicies.map((p): SearchItem => ({
      id: `policy:${p.id}`,
      kind: 'policy',
      label: p.name,
      hint: 'Windows policy',
      to: `/p/mdm/windows/policies/${p.id}`,
    })),
    ...data.appleProfiles.map((p): SearchItem => ({
      id: `profile:${p.id}`,
      kind: 'policy',
      label: p.name,
      hint: 'Apple profile',
      to: `/p/mdm/apple/profiles/${p.id}`,
    })),
  ]
}

/** 0 = label starts with the query, 1 = a word in the label does, 2 = it appears anywhere. */
function rank(item: SearchItem, q: string): number | null {
  const label = item.label.toLowerCase()
  if (label.startsWith(q)) return 0
  if (label.split(/[\s\-–/]+/).some((w) => w.startsWith(q))) return 1
  if (label.includes(q) || item.terms?.toLowerCase().includes(q)) return 2
  return null
}

export function search(items: SearchItem[], query: string, limit = 20): SearchItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return items
    .map((item, i) => ({ item, i, r: rank(item, q) }))
    .filter((x): x is { item: SearchItem; i: number; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.item)
}
