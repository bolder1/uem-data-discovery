// Pure settings logic: load, save and compare. The React side lives in useSettings.tsx.
import { DEFAULT_SETTINGS, FIELDS, type SectionId, type SettingField, type SettingValue } from './sections'

export const SETTINGS_KEY = 'uem.settings'

export type Settings = Record<string, SettingValue>

export interface Change {
  key: string
  label: string
  section: SectionId
  before: string
  after: string
}

const clamp = (n: number, f: SettingField) => Math.min(f.max ?? Infinity, Math.max(f.min ?? -Infinity, Math.round(n)))

/** A stored value if it has the field's kind, otherwise undefined. */
function coerce(f: SettingField, v: unknown): SettingValue | undefined {
  switch (f.kind) {
    case 'number':
      return typeof v === 'number' && Number.isFinite(v) ? clamp(v, f) : undefined
    case 'toggle':
      return typeof v === 'boolean' ? v : undefined
    case 'select':
      return typeof v === 'string' && (!f.options || f.options.some((o) => o.value === v)) ? v : undefined
    case 'multiselect':
      return Array.isArray(v) && v.every((x) => typeof x === 'string')
        ? f.options ? v.filter((x) => f.options!.some((o) => o.value === x)) : v
        : undefined
    default:
      return typeof v === 'string' ? v : undefined
  }
}

/** Saved settings over the defaults. Unknown keys and wrong kinds are dropped; numbers are clamped. */
export function loadSettings(raw: string | null): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS }
  if (!raw) return out
  try {
    const parsed = JSON.parse(raw) as { v?: number; settings?: Record<string, unknown> }
    if (parsed?.v !== 1 || !parsed.settings || typeof parsed.settings !== 'object') return out
    for (const f of FIELDS) {
      const v = coerce(f, parsed.settings[f.key])
      if (v !== undefined) out[f.key] = v
    }
  } catch {
    // Unreadable: the defaults stand.
  }
  return out
}

export const serializeSettings = (s: Settings) => JSON.stringify({ v: 1, settings: s })

/** A value the way the Review sheet says it. */
export function describeValue(f: SettingField, v: SettingValue | undefined): string {
  if (v === undefined || v === '') return 'Not set'
  if (f.kind === 'toggle') return v ? 'On' : 'Off'
  if (f.kind === 'number') return f.unit ? `${v} ${f.unit}` : String(v)
  const label = (x: string) => f.options?.find((o) => o.value === x)?.label ?? x
  if (Array.isArray(v)) return v.length ? v.map(label).join(', ') : 'None'
  return label(String(v))
}

const same = (a: SettingValue | undefined, b: SettingValue | undefined) =>
  Array.isArray(a) || Array.isArray(b) ? JSON.stringify(a) === JSON.stringify(b) : a === b

/** Every field whose draft differs from what is saved, in section order. */
export function diffSettings(saved: Settings, draft: Settings): Change[] {
  return FIELDS.filter((f) => !same(saved[f.key], draft[f.key])).map((f) => ({
    key: f.key,
    label: f.label,
    section: f.section,
    before: describeValue(f, saved[f.key]),
    after: describeValue(f, draft[f.key]),
  }))
}
