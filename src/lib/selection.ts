// Row selection for list pages. Selection is always read through the visible ids,
// so a search or filter can never leave hidden rows selected for a bulk action.
import { useState } from 'react'

export const toggle = (set: Set<string>, id: string): Set<string> => {
  const next = new Set(set)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

/** All visible selected → select none; otherwise select every visible row. Hidden ids are dropped either way. */
export const toggleAll = (set: Set<string>, visibleIds: string[]): Set<string> =>
  visibleIds.length > 0 && visibleIds.every((id) => set.has(id)) ? new Set() : new Set(visibleIds)

export const visibleSelected = (set: Set<string>, visibleIds: string[]): string[] => visibleIds.filter((id) => set.has(id))

export function useSelection(visibleIds: string[]) {
  const [set, setSet] = useState<Set<string>>(() => new Set())
  const selected = visibleSelected(set, visibleIds)
  return {
    selected,
    isSelected: (id: string) => set.has(id) && visibleIds.includes(id),
    toggle: (id: string) => setSet((s) => toggle(s, id)),
    toggleAll: () => setSet((s) => toggleAll(s, visibleIds)),
    clear: () => setSet(new Set()),
    allChecked: visibleIds.length > 0 && selected.length === visibleIds.length,
    someChecked: selected.length > 0 && selected.length < visibleIds.length,
  }
}

/** Esc clears the selection, unless something open (dialog, menu, select) already handled it, or the key went to a text field. */
export function clearsSelection(e: { key: string; defaultPrevented: boolean; target: unknown }): boolean {
  const tag = (e.target as { tagName?: string } | null)?.tagName
  return e.key === 'Escape' && !e.defaultPrevented && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT'
}
