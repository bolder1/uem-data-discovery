import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { registerSearchSource } from '../search/searchIndex'
import { FIELDS, SECTIONS, sectionById, type SettingValue } from './sections'
import { SETTINGS_KEY, diffSettings, loadSettings, serializeSettings, type Settings } from './settingsStore'
import { SettingsContext, type AuditEntry } from './settingsContext'

const ADMIN = 'gautam.b'
const read = () => (typeof localStorage === 'undefined' ? loadSettings(null) : loadSettings(localStorage.getItem(SETTINGS_KEY)))

// Every section and field is findable from Ctrl+K and opens its section.
registerSearchSource(() => [
  ...SECTIONS.map((s) => ({ id: `setting:section:${s.id}`, kind: 'setting' as const, label: s.label, hint: 'Settings', terms: s.description, to: `/p/settings/${s.id}` })),
  ...FIELDS.map((f) => ({
    id: `setting:${f.key}`, kind: 'setting' as const, label: f.label,
    hint: `Settings › ${sectionById(f.section)?.label}`, terms: f.help, to: `/p/settings/${f.section}`,
  })),
])

/** Organisation settings: what is saved, and one draft across every section. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Settings>(read)
  const [draft, setDraft] = useState<Settings>(saved)
  const [lastSaved, setLastSaved] = useState<AuditEntry | null>(null)
  const savedRef = useRef(saved)
  useEffect(() => {
    savedRef.current = saved
  }, [saved])

  // Another tab saved: take its values, and replace the draft only if it had no edits.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SETTINGS_KEY) return
      const next = loadSettings(e.newValue)
      const prev = savedRef.current
      setDraft((d) => (diffSettings(prev, d).length === 0 ? next : d))
      setSaved(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const set = useCallback((key: string, v: SettingValue) => setDraft((d) => ({ ...d, [key]: v })), [])
  const discard = useCallback(() => setDraft(saved), [saved])
  const save = useCallback(() => {
    localStorage.setItem(SETTINGS_KEY, serializeSettings(draft))
    setSaved(draft)
    const entry = { at: new Date().toISOString(), by: ADMIN }
    setLastSaved(entry)
    return entry
  }, [draft])

  const changes = useMemo(() => diffSettings(saved, draft), [saved, draft])
  const value = useMemo(() => ({ saved, draft, changes, set, discard, save, lastSaved }), [saved, draft, changes, set, discard, save, lastSaved])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
