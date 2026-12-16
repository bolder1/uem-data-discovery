// Getting Started checklist rules. Pure, so the page only renders what these return.
// Spec: docs/superpowers/specs/2026-12-16-getting-started-design.md

export type Platform = 'windows' | 'macos' | 'ios' | 'android' | 'linux'

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'ios', label: 'iPhone & iPad' },
  { id: 'android', label: 'Android' },
  { id: 'linux', label: 'Linux' },
]

export type GroupId = 'apple' | 'windows' | 'android' | 'linux' | 'next'
export type StepId = 'apns' | 'abm' | 'winEnroll' | 'entra' | 'androidEnterprise' | 'linuxAgent' | 'enroll' | 'policy' | 'app' | 'dataSource' | 'cloudApp'

export interface StepDef {
  id: StepId
  group: GroupId
  title: string
  why: string
  optional?: boolean
  /** A step with `to` links to an existing page; without, it opens the setup drawer. */
  to?: string
}

export type StepStatus = 'todo' | 'attention' | 'done' | 'locked'

export interface GSState {
  platforms: Platform[]
  done: StepId[]
}

export const GROUP_LABEL: Record<GroupId, string> = {
  apple: 'Apple',
  windows: 'Windows',
  android: 'Android',
  linux: 'Linux',
  next: 'Next steps',
}

const STEPS: StepDef[] = [
  { id: 'apns', group: 'apple', title: 'Upload Apple push certificate', why: 'Required before any Mac, iPhone or iPad can enroll.' },
  { id: 'abm', group: 'apple', title: 'Connect Apple Business Manager', why: 'Lets new Apple devices enroll themselves out of the box.', optional: true },
  { id: 'winEnroll', group: 'windows', title: 'Turn on Windows enrollment', why: 'Allows Windows PCs to join with a work account.' },
  { id: 'entra', group: 'windows', title: 'Connect Microsoft Entra ID', why: 'Enables Autopilot, so new PCs set themselves up.', optional: true },
  { id: 'androidEnterprise', group: 'android', title: 'Bind Android Enterprise', why: 'Required to manage Android devices and their work apps.' },
  { id: 'linuxAgent', group: 'linux', title: 'Download the Linux agent', why: 'The agent reports inventory and applies policies.' },
  { id: 'enroll', group: 'next', title: 'Enroll your first device', why: 'Bring one device under management to see it in Devices.', to: '/devices' },
  { id: 'policy', group: 'next', title: 'Create your first policy', why: 'Set the rules your devices follow, from passcodes to USB control.', to: '/policies/new' },
  { id: 'app', group: 'next', title: 'Add an app', why: 'Make an app available to install on managed devices.', to: '/mdm/apple/app-library' },
  // UEM revamp: data and cloud-app protection are part of setup, not a separate product.
  { id: 'dataSource', group: 'next', title: 'Connect a data source', why: 'Scan storage like AWS S3 or SharePoint for sensitive files.', optional: true, to: '/data-discovery/sources' },
  { id: 'cloudApp', group: 'next', title: 'Review cloud apps', why: 'See which SaaS apps people use and decide which to allow.', optional: true, to: '/cloud-apps' },
]

const PLATFORM_GROUP: Record<Platform, GroupId> = {
  windows: 'windows',
  macos: 'apple',
  ios: 'apple',
  android: 'android',
  linux: 'linux',
}

const STEP_IDS = new Set<string>(STEPS.map((s) => s.id))
const PLATFORM_IDS = new Set<string>(PLATFORMS.map((p) => p.id))

/** Groups chosen platforms map to, in PLATFORMS order, without repeats. */
function groupsFor(platforms: Platform[]): GroupId[] {
  const chosen = new Set(platforms)
  return [...new Set(PLATFORMS.filter((p) => chosen.has(p.id)).map((p) => PLATFORM_GROUP[p.id]))]
}

export function stepsFor(platforms: Platform[]): StepDef[] {
  const groups = groupsFor(platforms)
  if (groups.length === 0) return []
  return [...groups, 'next' as const].flatMap((g) => STEPS.filter((s) => s.group === g))
}

export function firstDeviceReady(state: GSState): boolean {
  const done = new Set(state.done)
  return groupsFor(state.platforms).some((g) =>
    STEPS.filter((s) => s.group === g && !s.optional).every((s) => done.has(s.id)),
  )
}

export function statusOf(step: StepDef, state: GSState): StepStatus {
  if (state.done.includes(step.id)) return 'done'
  if (step.id === 'enroll' && !firstDeviceReady(state)) return 'locked'
  if (step.group !== 'next' && !step.optional) return 'attention'
  return 'todo'
}

export function progress(steps: StepDef[], state: GSState): { done: number; total: number } {
  // Optional steps count toward the total (spec proposal): the list is honest about
  // everything shown. Only steps on the page count, so finished steps of a platform
  // the admin later removed drop out of both numbers.
  const done = new Set(state.done)
  return { done: steps.filter((s) => done.has(s.id)).length, total: steps.length }
}

export function parseState(raw: string | null): GSState {
  const empty: GSState = { platforms: [], done: [] }
  if (!raw) return empty
  try {
    const v: unknown = JSON.parse(raw)
    if (!v || typeof v !== 'object' || Array.isArray(v)) return empty
    const o = v as { platforms?: unknown; done?: unknown }
    const list = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [])
    return {
      platforms: [...new Set(list(o.platforms).filter((p) => PLATFORM_IDS.has(p)))] as Platform[],
      done: [...new Set(list(o.done).filter((s) => STEP_IDS.has(s)))] as StepId[],
    }
  } catch {
    return empty
  }
}
