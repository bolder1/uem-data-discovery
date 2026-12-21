// First-time onboarding: the rules, kept pure so both options (A guided, B explore)
// render only what these return. Spec: docs/superpowers/specs/2026-12-18-onboarding-two-options.md
//
// The device model from the 17 Dec meeting: a PC gets the agent, the person on it
// enters the token key, that sends an enrollment request, and the PC appears in
// Devices only after an admin approves it.
import type { Platform } from './gettingStarted'

export type Protect = 'dlp' | 'mdm'
export type Fleet = 'small' | 'medium' | 'large'
export type Priority = 'usb' | 'uploads' | 'email' | 'passcode' | 'updates' | 'lost'
export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface Answers {
  protect: Protect[]
  platforms: Platform[]
  fleet: Fleet | null
  priorities: Priority[]
}

export interface EnrollRequest {
  id: string
  device: string
  os: string
  user: string
  at: string
  status: RequestStatus
  decidedAt?: string
}

export interface OnboardingState {
  welcome: 'todo' | 'answered' | 'skipped'
  answers: Answers
  agentDownloaded: boolean
  tokenCopied: boolean
  requests: EnrollRequest[]
  /** A starter policy picked while waiting (a policy template id). */
  template: string | null
  /** The admin has left onboarding (A: finished the flow; B: dismissed the guide). */
  finished: boolean
}

export const EMPTY_ANSWERS: Answers = { protect: [], platforms: [], fleet: null, priorities: [] }

export const INITIAL: OnboardingState = {
  welcome: 'todo', answers: EMPTY_ANSWERS, agentDownloaded: false, tokenCopied: false,
  requests: [], template: null, finished: false,
}

/** Placeholder until the token key questions are answered (spec, open question 1). */
export const TOKEN_KEY = 'MOAG-7F3K-Q9P2-X4LM'

export const PROTECT: { id: Protect; label: string; detail: string }[] = [
  { id: 'dlp', label: 'Data loss prevention', detail: 'Stop sensitive files leaving through USB drives, uploads, email and print.' },
  { id: 'mdm', label: 'Mobile device management', detail: 'Keep phones and laptops secure: passcodes, encryption, updates, apps and lost devices.' },
]

export const FLEET: { id: Fleet; label: string }[] = [
  { id: 'small', label: 'Fewer than 50' },
  { id: 'medium', label: '50 to 500' },
  { id: 'large', label: 'More than 500' },
]

export const PRIORITIES: { id: Priority; label: string; for: Protect }[] = [
  { id: 'usb', label: 'Files copied to USB drives', for: 'dlp' },
  { id: 'uploads', label: 'Uploads to personal cloud storage', for: 'dlp' },
  { id: 'email', label: 'Sensitive data in outgoing email', for: 'dlp' },
  { id: 'passcode', label: 'Passcodes and disk encryption', for: 'mdm' },
  { id: 'updates', label: 'Keeping operating systems updated', for: 'mdm' },
  { id: 'lost', label: 'Lost or stolen devices', for: 'mdm' },
]

/** Priorities that fit what the admin wants to protect; all of them if nothing was picked. */
export const prioritiesFor = (protect: Protect[]) =>
  PRIORITIES.filter((p) => protect.length === 0 || protect.includes(p.for))

/** Which priority maps to which ready-made policy template, where one exists. */
const TEMPLATE_FOR: Partial<Record<Priority, string>> = {
  usb: 't-finance-usb',
  uploads: 't-pii-uploads',
  email: 't-mail-pii',
}

/** Starter policy templates for the admin's answers, best first; a sensible default if none fit. */
export function suggestedTemplates(a: Answers): string[] {
  const picked = a.priorities.map((p) => TEMPLATE_FOR[p]).filter((t): t is string => !!t)
  if (picked.length) return picked
  return a.protect.includes('dlp') || a.protect.length === 0 ? ['t-pii-uploads', 't-finance-usb'] : []
}

/** Data protection runs on the agent platforms only (assumed; spec, open question 3). */
export const DLP_PLATFORMS: Platform[] = ['windows', 'macos']

/** The platform onboarding walks first: Windows when chosen (the meeting's worked example). */
export function firstPlatform(a: Answers): Platform {
  return a.platforms.includes('windows') || a.platforms.length === 0 ? 'windows' : a.platforms[0]
}

/* ── transitions ─────────────────────────────────────────── */

export const answer = (s: OnboardingState, answers: Answers): OnboardingState => ({ ...s, welcome: 'answered', answers })
export const skip = (s: OnboardingState): OnboardingState => ({ ...s, welcome: 'skipped' })
export const download = (s: OnboardingState): OnboardingState => ({ ...s, agentDownloaded: true })
export const copyToken = (s: OnboardingState): OnboardingState => ({ ...s, tokenCopied: true })
export const chooseTemplate = (s: OnboardingState, id: string | null): OnboardingState => ({ ...s, template: id })
export const finish = (s: OnboardingState): OnboardingState => ({ ...s, finished: true })
export const resume = (s: OnboardingState): OnboardingState => ({ ...s, finished: false })

/** Stand-ins for PCs entering the token key, used by the prototype's "Simulate" button. */
const SIMULATED = [
  { device: 'DESKTOP-7Q2M4K', os: 'Windows 11 Pro', user: 'gautam@acme.com' },
  { device: 'FIN-LT-0142', os: 'Windows 11 Enterprise', user: 'meera.iyer@acme.com' },
  { device: 'ENG-LT-0388', os: 'Windows 11 Pro', user: 'ravi.kulkarni@acme.com' },
]

/** A PC entered the token key: its enrollment request arrives, waiting for approval. */
export function simulateRequest(s: OnboardingState, at: string): OnboardingState {
  const next = SIMULATED[s.requests.length % SIMULATED.length]
  const n = s.requests.length
  const device = n < SIMULATED.length ? next.device : `${next.device}-${Math.floor(n / SIMULATED.length) + 1}`
  return { ...s, requests: [...s.requests, { id: `req-${n + 1}`, ...next, device, at, status: 'pending' }] }
}

export function decide(s: OnboardingState, id: string, status: Exclude<RequestStatus, 'pending'>, at: string): OnboardingState {
  return { ...s, requests: s.requests.map((r) => (r.id === id && r.status === 'pending' ? { ...r, status, decidedAt: at } : r)) }
}

/* ── derived ─────────────────────────────────────────────── */

export const pendingRequests = (s: OnboardingState) => s.requests.filter((r) => r.status === 'pending')
export const approvedDevices = (s: OnboardingState) => s.requests.filter((r) => r.status === 'approved')
export const hasFirstDevice = (s: OnboardingState) => approvedDevices(s).length > 0

/** Where the first device stands, for status lines and the guided flow. */
export type Stage = 'agent' | 'token' | 'approve' | 'done'
export function stage(s: OnboardingState): Stage {
  if (hasFirstDevice(s)) return 'done'
  if (pendingRequests(s).length) return 'approve'
  if (s.agentDownloaded) return 'token'
  return 'agent'
}

export interface NextTask {
  title: string
  detail: string
  cta: string
  to: string
}

/**
 * The one thing the admin should do next, shown on Home and in banners.
 * The meeting's rule: after onboarding, the admin always knows their next task.
 * Return null when onboarding is behind them and nothing is outstanding.
 */
export function nextTask(s: OnboardingState): NextTask | null {
  // TODO(human): decide the admin's next task from the onboarding state.
  void s
  return null
}

/* ── storage ─────────────────────────────────────────────── */

const isArr = (v: unknown): v is unknown[] => Array.isArray(v)

/** Reads a stored state; anything malformed falls back to a fresh start. */
export function parseOnboarding(raw: string | null): OnboardingState {
  if (!raw) return INITIAL
  try {
    const v = JSON.parse(raw) as Partial<OnboardingState>
    if (!v || typeof v !== 'object' || !isArr(v.requests)) return INITIAL
    return {
      ...INITIAL,
      ...v,
      answers: { ...EMPTY_ANSWERS, ...(v.answers ?? {}) },
      requests: v.requests as EnrollRequest[],
    }
  } catch {
    return INITIAL
  }
}
