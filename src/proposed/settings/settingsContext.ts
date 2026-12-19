import { createContext, useContext } from 'react'
import type { SettingValue } from './sections'
import type { Change, Settings } from './settingsStore'

export interface AuditEntry {
  at: string
  by: string
}

export interface SettingsStore {
  saved: Settings
  draft: Settings
  changes: Change[]
  set: (key: string, v: SettingValue) => void
  discard: () => void
  save: () => AuditEntry
  lastSaved: AuditEntry | null
}

export const SettingsContext = createContext<SettingsStore | null>(null)

export function useSettings(): SettingsStore {
  const s = useContext(SettingsContext)
  if (!s) throw new Error('useSettings needs a SettingsProvider')
  return s
}

/** A saved value, for the parts of the console a setting drives. */
export function useSetting<T extends SettingValue>(key: 'staleDays' | 'enablePortal' | 'approvalRequired'): T {
  return useSettings().saved[key] as T
}
