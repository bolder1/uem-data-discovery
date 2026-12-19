// The Home dashboards: the saved list, which one is open, and Customize mode's draft with Undo/Redo.
import { useCallback, useState } from 'react'
import { LAYOUTS, type LayoutDef } from './layouts'
import { DASHBOARDS_KEY, loadDashboards, serializeDashboards } from './storage'
import { canRedo, canUndo, push, redo, startHistory, undo, type History } from './history'
import { uid, type Dashboard } from './model'

function readStored(): Dashboard[] {
  try {
    return loadDashboards(localStorage.getItem(DASHBOARDS_KEY))
  } catch {
    return loadDashboards(null)
  }
}

function store(ds: Dashboard[]) {
  try {
    localStorage.setItem(DASHBOARDS_KEY, serializeDashboards(ds))
  } catch {
    /* storage blocked: lasts until reload */
  }
}

export function useDashboards() {
  const [dashboards, setDashboards] = useState<Dashboard[]>(readStored)
  const [activeId, setActiveId] = useState(() => dashboards[0].id)
  const [edit, setEdit] = useState<History<Dashboard> | null>(null)

  const save = useCallback((next: Dashboard[]) => {
    setDashboards(next)
    store(next)
  }, [])

  const saved = dashboards.find((d) => d.id === activeId) ?? dashboards[0]
  const active = edit?.present ?? saved

  /** Outside Customize: saves at once (range, theme). Inside: becomes an undoable step. */
  const update = (fn: (d: Dashboard) => Dashboard) => {
    if (edit) setEdit((h) => (h ? push(h, fn(h.present)) : h))
    else save(dashboards.map((d) => (d.id === saved.id ? fn(d) : d)))
  }

  return {
    dashboards,
    active,
    editing: edit !== null,
    canUndo: edit ? canUndo(edit) : false,
    canRedo: edit ? canRedo(edit) : false,
    setActive: (id: string) => {
      if (!edit) setActiveId(id)
    },
    update,
    beginEdit: () => setEdit(startHistory(saved)),
    commit: () => {
      if (edit) save(dashboards.map((d) => (d.id === saved.id ? edit.present : d)))
      setEdit(null)
    },
    cancel: () => setEdit(null),
    undo: () => setEdit((h) => (h ? undo(h) : h)),
    redo: () => setEdit((h) => (h ? redo(h) : h)),
    create: (name: string, layoutId: LayoutDef['id']) => {
      const layout = LAYOUTS.find((l) => l.id === layoutId) ?? LAYOUTS[LAYOUTS.length - 1]
      const d: Dashboard = { id: uid('dash'), name: name.trim() || layout.name, rows: layout.build(), theme: 'default', range: '7d' }
      save([...dashboards, d])
      setActiveId(d.id)
      return d
    },
    rename: (id: string, name: string) => {
      if (name.trim()) save(dashboards.map((d) => (d.id === id ? { ...d, name: name.trim() } : d)))
    },
    duplicate: (id: string) => {
      const src = dashboards.find((d) => d.id === id)
      if (!src) return
      const copy: Dashboard = { ...structuredClone(src), id: uid('dash'), name: `${src.name} copy` }
      save([...dashboards, copy])
      setActiveId(copy.id)
    },
    remove: (id: string) => {
      if (dashboards.length <= 1) return
      const next = dashboards.filter((d) => d.id !== id)
      save(next)
      if (id === activeId) setActiveId(next[0].id)
    },
  }
}
