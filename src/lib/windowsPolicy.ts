// Pure rules for Windows Management Policies. Every function takes the
// category definition explicitly so it can be tested with a small fixture.
import type {
  CategoryDef,
  CategoryId,
  CategorySettings,
  PolicyStatus,
  SettingDef,
  Value,
  WindowsPolicy,
} from '@/data/windowsPolicySchema'
import { CATEGORIES } from '@/data/windowsPolicySchema'

const allSettings = (cat: CategoryDef) => cat.sections.flatMap((s) => s.settings)

const isEmpty = (v: Value | undefined) =>
  v === undefined || v === '' || (Array.isArray(v) && v.length === 0)

const sameValue = (a: Value | undefined, b: Value) =>
  Array.isArray(a) || Array.isArray(b) ? JSON.stringify(a) === JSON.stringify(b) : a === b

/** A setting is visible when it has no condition, or its parent is visible and holds an allowed value. */
export function isVisible(cat: CategoryDef, setting: SettingDef, values: CategorySettings): boolean {
  if (!setting.showWhen) return true
  const conds = Array.isArray(setting.showWhen) ? setting.showWhen : [setting.showWhen]
  return conds.every((cond) => {
    const parent = allSettings(cat).find((s) => s.id === cond.setting)
    if (parent && !isVisible(cat, parent, values)) return false
    return cond.in.some((v) => sameValue(values[cond.setting], v))
  })
}

/** The setting ids a setting's visibility depends on. */
export function conditionSettings(setting: SettingDef): string[] {
  if (!setting.showWhen) return []
  return (Array.isArray(setting.showWhen) ? setting.showWhen : [setting.showWhen]).map((c) => c.setting)
}

/** What gets saved: visible, non-empty values only. Hidden values stay in the draft, never in the policy. */
export function effectiveSettings(cat: CategoryDef, values: CategorySettings): CategorySettings {
  const out: CategorySettings = {}
  for (const s of allSettings(cat)) {
    const v = values[s.id]
    if (!isEmpty(v) && isVisible(cat, s, values)) out[s.id] = v as Value
  }
  return out
}

export function managedSettings(
  cat: CategoryDef,
  values: CategorySettings,
): { setting: SettingDef; value: Value }[] {
  const eff = effectiveSettings(cat, values)
  return allSettings(cat)
    .filter((s) => s.id in eff)
    .map((s) => ({ setting: s, value: eff[s.id] }))
}

export interface PolicyDraft {
  name: string
  description: string
  chosen: CategoryId[]
  values: Partial<Record<CategoryId, CategorySettings>>
  groupIds: string[]
}

export function buildPolicy(
  draft: PolicyDraft,
  order: number,
  catalog: CategoryDef[],
): Omit<WindowsPolicy, 'id' | 'audit'> {
  const categories: WindowsPolicy['categories'] = {}
  for (const cat of catalog) {
    if (draft.chosen.includes(cat.id)) categories[cat.id] = effectiveSettings(cat, draft.values[cat.id] ?? {})
  }
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    order,
    enabled: true,
    categories,
    groupIds: draft.groupIds,
  }
}

export function policyStatus(p: WindowsPolicy): PolicyStatus {
  if (!p.enabled) return 'off'
  if (p.groupIds.length === 0) return 'notAssigned'
  return 'active'
}

/** Higher-ranked, enabled policies that reach a shared group and configure the same category. */
export function overriddenBy(
  p: WindowsPolicy,
  all: WindowsPolicy[],
): { policyId: string; categoryId: CategoryId }[] {
  const out: { policyId: string; categoryId: CategoryId }[] = []
  const mine = Object.keys(p.categories) as CategoryId[]
  for (const other of [...all].sort((a, b) => a.order - b.order)) {
    if (other.id === p.id || !other.enabled || other.order >= p.order) continue
    if (!other.groupIds.some((g) => p.groupIds.includes(g))) continue
    for (const c of mine) if (other.categories[c]) out.push({ policyId: other.id, categoryId: c })
  }
  return out
}

const normName = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()

export function isNameTaken(name: string, all: WindowsPolicy[], selfId?: string): boolean {
  const n = normName(name)
  return all.some((p) => p.id !== selfId && normName(p.name) === n)
}

/** A free name for a copy: "X (copy)", then "X (copy 2)", "X (copy 3)"… */
export function copyName(name: string, all: Pick<WindowsPolicy, 'id' | 'name'>[]): string {
  const taken = (n: string) => isNameTaken(n, all as WindowsPolicy[])
  if (!taken(`${name} (copy)`)) return `${name} (copy)`
  let i = 2
  while (taken(`${name} (copy ${i})`)) i++
  return `${name} (copy ${i})`
}

export function parseNumberInput(raw: string, min = 0, max?: number): { value?: number; error?: string } {
  const t = raw.trim()
  if (t === '') return {}
  const n = Number(t)
  if (!Number.isFinite(n)) return { error: 'Enter a number' }
  if (n < min) return { error: `Must be ${min} or more` }
  if (max !== undefined && n > max) return { error: `Must be ${max} or less` }
  return { value: n }
}

export function movePolicy(all: WindowsPolicy[], id: string, dir: 'up' | 'down'): WindowsPolicy[] {
  const list = [...all].sort((a, b) => a.order - b.order)
  const i = list.findIndex((p) => p.id === id)
  const j = dir === 'up' ? i - 1 : i + 1
  if (i >= 0 && j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]]
  return list.map((p, k) => ({ ...p, order: k + 1 }))
}

export function kioskAppProblem(p: Pick<WindowsPolicy, 'categories'>): string | null {
  const kiosk = p.categories.kiosk
  if (!kiosk || kiosk.appType !== 'singleApp' || !kiosk.app) return null
  const apps = p.categories.appCatalog?.apps
  return Array.isArray(apps) && apps.includes(String(kiosk.app))
    ? null
    : "Kiosk app is not in this policy's App Catalog"
}

/** Errors for visible settings only: required-but-empty, and out-of-range numbers. */
export function validateCategory(cat: CategoryDef, values: CategorySettings): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const s of allSettings(cat)) {
    if (!isVisible(cat, s, values)) continue
    const v = values[s.id]
    if (s.required && isEmpty(v)) errors[s.id] = 'Required'
    else if (s.kind === 'number' && v !== undefined) {
      const r = parseNumberInput(String(v), s.min ?? 0, s.max)
      if (r.error) errors[s.id] = r.error
    }
  }
  return errors
}

export function formatValue(setting: SettingDef, value: Value): string {
  const label = (v: string) => setting.options?.find((o) => o.value === v)?.label ?? v
  if (Array.isArray(value)) return value.map(label).join(', ')
  if (typeof value === 'boolean') return value ? 'On' : 'Off'
  if (typeof value === 'number') return setting.unit ? `${value} ${setting.unit}` : String(value)
  return label(value)
}

/** The first chosen category, in chosen order, that has a validation error. */
export function firstInvalidCategory(
  chosen: CategoryId[],
  values: Partial<Record<CategoryId, CategorySettings>>,
  catalog: CategoryDef[] = CATEGORIES,
): CategoryId | null {
  for (const id of chosen) {
    const cat = catalog.find((c) => c.id === id)
    if (cat && Object.keys(validateCategory(cat, values[id] ?? {})).length > 0) return id
  }
  return null
}

/** Ids of the other sections in a category with settings that show or hide based on a setting in `sectionId`. */
export function linkedSections(cat: CategoryDef, sectionId: string): string[] {
  const own = new Set(cat.sections.find((s) => s.id === sectionId)?.settings.map((s) => s.id) ?? [])
  return cat.sections
    .filter((s) => s.id !== sectionId && s.settings.some((d) => conditionSettings(d).some((c) => own.has(c))))
    .map((s) => s.id)
}

/** How many settings each section currently shows. */
export function visibleCounts(cat: CategoryDef, values: CategorySettings): Record<string, number> {
  return Object.fromEntries(cat.sections.map((s) => [s.id, s.settings.filter((d) => isVisible(cat, d, values)).length]))
}
