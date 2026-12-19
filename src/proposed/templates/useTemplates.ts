import { useCallback, useEffect, useState } from 'react'
import {
  MINIORANGE_TEMPLATES,
  TEMPLATES_KEY,
  loadTemplates,
  savedTemplates,
  serializeTemplates,
  type PolicyTemplate,
} from '@/data/policyTemplates'
import { uid } from '@/proposed/dashboard/model'

/** The admin's own templates (saved in this browser) and the miniOrange store. */
export function useTemplates() {
  const [yours, setYours] = useState<PolicyTemplate[]>(savedTemplates)

  useEffect(() => {
    localStorage.setItem(TEMPLATES_KEY, serializeTemplates(yours))
  }, [yours])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TEMPLATES_KEY) setYours(loadTemplates(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /** Copy a store template into yours; returns the copy's id so Undo can remove it. */
  const add = useCallback((id: string) => {
    const t = MINIORANGE_TEMPLATES.find((x) => x.id === id)
    if (!t) return null
    const copy: PolicyTemplate = { ...structuredClone(t), id: uid('tpl'), source: 'yours' }
    setYours((all) => [copy, ...all])
    return copy.id
  }, [])

  const remove = useCallback((id: string) => setYours((all) => all.filter((t) => t.id !== id)), [])

  const saveFrom = useCallback(
    (name: string, summary: string, settings: Pick<PolicyTemplate, 'platform' | 'windows' | 'apple' | 'category'>) => {
      const t: PolicyTemplate = { id: uid('tpl'), name, summary, source: 'yours', ...structuredClone(settings) }
      setYours((all) => [t, ...all])
      return t.id
    },
    [],
  )

  return { yours, store: MINIORANGE_TEMPLATES, add, remove, saveFrom }
}

