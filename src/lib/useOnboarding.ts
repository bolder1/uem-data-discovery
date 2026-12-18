// Onboarding state kept per browser, one store so Home, Enroll, Devices and the
// guided flow all move together. Same pattern as useGettingStarted.
import { useSyncExternalStore } from 'react'
import * as O from './onboarding'

const KEY = 'uem-onboarding-v1'
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

let cachedRaw: string | null | undefined
let cached: O.OnboardingState = O.INITIAL
let memory: O.OnboardingState | null = null

function read(): string | null {
  try { return localStorage.getItem(KEY) } catch { return null }
}

function snapshot(): O.OnboardingState {
  if (memory) return memory
  const raw = read()
  if (raw !== cachedRaw) { cachedRaw = raw; cached = O.parseOnboarding(raw) }
  return cached
}

function write(next: O.OnboardingState) {
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { memory = next }
  listeners.forEach((l) => l())
}

const update = (f: (s: O.OnboardingState) => O.OnboardingState) => write(f(snapshot()))
const now = () => new Date().toISOString()

export const onboardingActions = {
  answer: (a: O.Answers) => update((s) => O.answer(s, a)),
  skip: () => update(O.skip),
  download: () => update(O.download),
  copyToken: () => update(O.copyToken),
  simulateRequest: () => update((s) => O.simulateRequest(s, now())),
  approve: (id: string) => update((s) => O.decide(s, id, 'approved', now())),
  reject: (id: string) => update((s) => O.decide(s, id, 'rejected', now())),
  chooseTemplate: (id: string | null) => update((s) => O.chooseTemplate(s, id)),
  finish: () => update(O.finish),
  resume: () => update(O.resume),
  reset: () => { memory = null; write(O.INITIAL) },
}

export function useOnboarding() {
  return useSyncExternalStore(subscribe, snapshot)
}
