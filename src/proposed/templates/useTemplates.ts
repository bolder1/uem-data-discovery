import { useCallback, useEffect, useRef, useState } from 'react'
import {
  MINIORANGE_TEMPLATES,
  TEMPLATES_KEY,
  loadTemplates,
  savedTemplates,
  writeTemplates,
  type PolicyTemplate,
} from '@/data/policyTemplates'
import { uid } from '@/proposed/dashboard/model'

/** The admin's own templates (saved in this browser) and the miniOrange store. */
export function useTemplates() {
  const [yours, setYours] = useState<PolicyTemplate[]>(savedTemplates)
  // The latest list, so a change can be written as it happens: nothing is written just by opening a page.
  const latest = useRef(yours)

  const commit = useCallback((change: (all: PolicyTemplate[]) => PolicyTemplate[]) => {
    const next = change(latest.current)
    latest.current = next
    setYours(next)
    writeTemplates(next)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== TEMPLATES_KEY) return
      latest.current = loadTemplates(e.newValue)
      setYours(latest.current)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /** Copy a store template into yours; returns the copy's id so Undo can remove it. */
  const add = useCallback((id: string) => {
    const t = MINIORANGE_TEMPLATES.find((x) => x.id === id)
    if (!t) return null
    const copy: PolicyTemplate = { ...structuredClone(t), id: uid('tpl'), source: 'yours' }
    commit((all) => [copy, ...all])
    return copy.id
  }, [commit])

  const remove = useCallback((id: string) => commit((all) => all.filter((t) => t.id !== id)), [commit])

  const saveFrom = useCallback(
    (name: string, summary: string, settings: Pick<PolicyTemplate, 'platform' | 'windows' | 'apple' | 'category'>) => {
      const t: PolicyTemplate = { id: uid('tpl'), name, summary, source: 'yours', ...structuredClone(settings) }
      commit((all) => [t, ...all])
      return t.id
    },
    [commit],
  )

  return { yours, store: MINIORANGE_TEMPLATES, add, remove, saveFrom }
}

