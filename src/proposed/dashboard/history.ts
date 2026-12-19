// Undo / Redo for Customize mode: what was, what is, what was undone.

export interface History<T> {
  past: T[]
  present: T
  future: T[]
}

const LIMIT = 30

export const startHistory = <T,>(present: T): History<T> => ({ past: [], present, future: [] })

export const push = <T,>(h: History<T>, next: T): History<T> => ({
  past: [...h.past, h.present].slice(-LIMIT),
  present: next,
  future: [],
})

export const undo = <T,>(h: History<T>): History<T> =>
  h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h

export const redo = <T,>(h: History<T>): History<T> =>
  h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h

export const canUndo = (h: History<unknown>) => h.past.length > 0
export const canRedo = (h: History<unknown>) => h.future.length > 0
