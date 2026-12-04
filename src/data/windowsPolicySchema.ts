// The Windows Management Policy settings schema. Every setting is defined once
// here; the create flow, the Review list and the detail summaries all render
// from it. See docs/superpowers/specs/2026-12-04-windows-policy-form-design.md.
import type { LucideIcon } from 'lucide-react'

export type CategoryId =
  | 'appCatalog'
  | 'kiosk'
  | 'restrictions'
  | 'osUpdates'
  | 'bitlocker'
  | 'defender'
  | 'passwords'
  | 'certificates'

export type Value = string | number | boolean | string[]

export type ControlKind =
  | 'toggle'
  | 'select'
  | 'multiselect'
  | 'number'
  | 'text'
  | 'chips'
  | 'time'
  | 'checkbox'
  | 'appList'
  | 'certList'
  | 'ruleList'

export interface Option {
  value: string
  label: string
}

/** Show a setting only while another setting in the same category holds one of `in`. */
export interface Condition {
  setting: string
  in: Value[]
}

export interface SettingDef {
  id: string
  label: string
  kind: ControlKind
  options?: Option[]
  unit?: string
  min?: number
  max?: number
  required?: boolean
  advanced?: boolean
  minOs?: 11
  showWhen?: Condition
  help?: string
  warning?: string
  /** The live-form settings (windowsLiveInventory) this setting replaces. */
  liveSource: string[]
}

export interface SectionDef {
  id: string
  title: string
  description?: string
  settings: SettingDef[]
}

export interface CategoryDef {
  id: CategoryId
  label: string
  description: string
  icon: LucideIcon
  sections: SectionDef[]
}

/** A category's values. A setting absent from the record is Not configured. */
export type CategorySettings = Record<string, Value>

export interface WindowsPolicy {
  id: string
  name: string
  description: string
  /** 1 = highest priority. */
  order: number
  enabled: boolean
  categories: Partial<Record<CategoryId, CategorySettings>>
  groupIds: string[]
  audit: { at: string; by: string }
}

export type PolicyStatus = 'active' | 'off' | 'notAssigned'

export const CATEGORIES: CategoryDef[] = []

export function categoryById(id: CategoryId): CategoryDef {
  const cat = CATEGORIES.find((c) => c.id === id)
  if (!cat) throw new Error(`Unknown category ${id}`)
  return cat
}
