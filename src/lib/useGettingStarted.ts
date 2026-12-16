// Getting Started answers, kept per browser like designVariant.ts.
// One store, so the page and the sidebar count update together.
import { useSyncExternalStore } from 'react'
import { parseState, type GSState, type Platform, type StepId } from './gettingStarted'

const KEY = 'uem-getting-started-v1'
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

let cachedRaw: string | null | undefined
let cached: GSState = { platforms: [], done: [] }
/** Set when storage refuses writes (private mode): answers live for this visit only. */
let memory: GSState | null = null

function read(): string | null {
  try { return localStorage.getItem(KEY) } catch { return null }
}

/** Parsed once per stored string, so React sees the same object until it changes. */
function snapshot(): GSState {
  if (memory) return memory
  const raw = read()
  if (raw !== cachedRaw) { cachedRaw = raw; cached = parseState(raw) }
  return cached
}

function write(next: GSState) {
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {
    memory = next
  }
  listeners.forEach((l) => l())
}

export function useGettingStarted() {
  const state = useSyncExternalStore(subscribe, snapshot)
  return {
    state,
    setPlatforms: (platforms: Platform[]) => write({ ...snapshot(), platforms }),
    markDone: (id: StepId) => { const s = snapshot(); if (!s.done.includes(id)) write({ ...s, done: [...s.done, id] }) },
    reset: () => write({ platforms: [], done: [] }),
  }
}
