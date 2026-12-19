import { Building2, FileStack, MonitorSmartphone, Network } from 'lucide-react'
import { CATEGORIES, categoryById, type CategoryId, type WindowsPolicy } from '@/data/windowsPolicySchema'
import { payloads } from '@/data/profiles'
import type { PolicyDraft } from '@/lib/windowsPolicy'

/** A starting point for a Windows policy or an Apple profile. */
export interface PolicyTemplate {
  id: string
  name: string
  platform: 'windows' | 'apple'
  category: string
  summary: string
  source: 'miniorange' | 'yours'
  /** Windows: the settings per category, as a saved policy stores them. */
  windows?: WindowsPolicy['categories']
  /** Apple: the payload keys the profile editor adds. */
  apple?: string[]
}

/** The Apple profile editor's templates, in the order Today shows them. */
export const APPLE_TEMPLATES = [
  { key: 'blank', label: 'Blank', icon: FileStack, blurb: 'Start empty and add settings yourself.', keys: [] as string[] },
  { key: 'baseline', label: 'Corporate baseline', icon: Building2, blurb: 'The usual floor for company phones.', keys: ['passcode', 'restrictions', 'wifi', 'lockmsg'] },
  { key: 'kiosk', label: 'Kiosk device', icon: MonitorSmartphone, blurb: 'One app, locked down, fixed Home Screen.', keys: ['kiosk', 'restrictions', 'homescreen'] },
  { key: 'network', label: 'Network & certificates', icon: Network, blurb: 'Get devices onto Wi-Fi and VPN with certificates.', keys: ['wifi', 'vpn', 'scep', 'dns'] },
]

const WINDOWS: PolicyTemplate[] = [
  {
    id: 'win-baseline', name: 'Corporate baseline', platform: 'windows', category: 'Security', source: 'miniorange',
    summary: 'Encryption, antivirus and a sign-in password for every company laptop.',
    windows: {
      bitlocker: { enforce: 'on', osMethod: 'xts256', osScope: 'used' },
      defender: { realtime: 'allow', behavior: 'allow', downloads: 'allow', cloudOn: 'on' },
      passwords: { devMinLength: 8, devSimple: 'block', autoLock: 10, maxFailed: 10 },
    },
  },
  {
    id: 'win-kiosk', name: 'Kiosk', platform: 'windows', category: 'Kiosk', source: 'miniorange',
    summary: 'A shared screen that opens one website and nothing else.',
    windows: {
      kiosk: { logonNames: ['kiosk'], appType: 'browser', url: 'https://intranet.example.com', navButtons: 'block' },
      restrictions: { camera: 'block', removableWrite: 'block', hotspot: 'block' },
    },
  },
  {
    id: 'win-bitlocker', name: 'BitLocker enforcement', platform: 'windows', category: 'Encryption', source: 'miniorange',
    summary: 'Encrypt the system drive with XTS-AES 256 and a TPM.',
    windows: {
      bitlocker: { enforce: 'on', osMethod: 'xts256', osScope: 'full', osStartup: 'tpm', fixedEnforce: 'on', fixedMethod: 'xts256', userSuspend: 'block' },
    },
  },
  {
    id: 'win-defender', name: 'Defender baseline', platform: 'windows', category: 'Security', source: 'miniorange',
    summary: 'Real-time and cloud protection, a weekly full scan and quarantine for threats.',
    windows: {
      defender: {
        realtime: 'allow', behavior: 'allow', downloads: 'allow', scripts: 'allow',
        scanType: 'full', scanDay: 'sun', scanTime: '02:00',
        actionLow: 'quarantine', actionMedium: 'quarantine', actionHigh: 'remove', actionSevere: 'remove',
        pua: 'block', cloudOn: 'on', networkMode: 'block',
      },
    },
  },
  {
    id: 'win-update-rings', name: 'Windows Update rings', platform: 'windows', category: 'Updates', source: 'miniorange',
    summary: 'Stable channel, a week of deferral for quality updates and a deadline to restart.',
    windows: {
      osUpdates: { autoUpdate: 'autoNotify', branch: 'ga', source: 'wu', deferQuality: 7, deferFeature: 30, deadlineQuality: 7, deadlineFeature: 14, graceQuality: 2 },
    },
  },
  {
    id: 'win-passwords', name: 'Password policy', platform: 'windows', category: 'Passwords', source: 'miniorange',
    summary: 'Twelve-character passwords, a lock after 5 minutes and an account lockout.',
    windows: {
      passwords: { devMinLength: 12, devSimple: 'block', devExpiry: 90, autoLock: 5, maxFailed: 10, lockThreshold: 5, lockDuration: 15, lockReset: 15 },
    },
  },
]

const APPLE_CATEGORY: Record<string, string> = { blank: 'General', baseline: 'Security', kiosk: 'Kiosk', network: 'Network' }

/** The miniOrange template store: six Windows templates, then the Apple editor's four. */
export const MINIORANGE_TEMPLATES: PolicyTemplate[] = [
  ...WINDOWS,
  ...APPLE_TEMPLATES.map((t) => ({
    id: `apple-${t.key}`, name: t.label, platform: 'apple' as const, category: APPLE_CATEGORY[t.key],
    summary: t.blurb, source: 'miniorange' as const, apple: [...t.keys],
  })),
]

/** What a template sets: each Windows category with its setting count, or the Apple payload count. */
export function templateSummary(t: PolicyTemplate): { category: string; count: number }[] {
  if (t.platform === 'apple') return t.apple?.length ? [{ category: 'Payloads', count: t.apple.length }] : []
  return Object.entries(t.windows ?? {}).map(([id, values]) => ({
    category: categoryById(id as CategoryId).label,
    count: Object.keys(values ?? {}).length,
  }))
}

/** A new-policy draft that starts from a Windows template. Values are copied, never shared. */
export function templateToDraft(t: PolicyTemplate): Partial<PolicyDraft> {
  const values: PolicyDraft['values'] = {}
  for (const [id, v] of Object.entries(t.windows ?? {})) values[id as CategoryId] = structuredClone(v)
  return { chosen: Object.keys(values) as CategoryId[], values }
}

export const TEMPLATES_KEY = 'uem.templates'

/** The admin's own templates as saved; anything unreadable gives an empty list. */
export function loadTemplates(raw: string | null): PolicyTemplate[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as { v?: number; templates?: unknown }
    if (parsed?.v !== 1 || !Array.isArray(parsed.templates)) return []
    return parsed.templates
      .filter(
        (t): t is PolicyTemplate =>
          !!t && typeof t === 'object' && typeof (t as PolicyTemplate).id === 'string' &&
          typeof (t as PolicyTemplate).name === 'string' &&
          ((t as PolicyTemplate).platform === 'windows' || (t as PolicyTemplate).platform === 'apple'),
      )
      .flatMap((t) => {
        const clean = keepKnownSettings(t)
        return clean ? [clean] : []
      })
  } catch {
    return []
  }
}

const WINDOWS_IDS = new Set<string>(CATEGORIES.map((c) => c.id))
const APPLE_KEYS = new Set<string>(payloads.map((p) => p.key))

/**
 * Keeps only the settings the current schema knows. A template that had settings and is left with
 * none is dropped; one saved empty on purpose (Blank) stays.
 */
function keepKnownSettings(t: PolicyTemplate): PolicyTemplate | null {
  if (t.platform === 'windows') {
    const before = t.windows && typeof t.windows === 'object' ? Object.entries(t.windows) : []
    const kept = before.filter(([id]) => WINDOWS_IDS.has(id))
    if (before.length > 0 && kept.length === 0) return null
    return { ...t, windows: Object.fromEntries(kept) as PolicyTemplate['windows'] }
  }
  const before = Array.isArray(t.apple) ? t.apple : []
  const kept = before.filter((k) => typeof k === 'string' && APPLE_KEYS.has(k))
  if (before.length > 0 && kept.length === 0) return null
  return { ...t, apple: kept }
}

export const serializeTemplates = (templates: PolicyTemplate[]) => JSON.stringify({ v: 1, templates })

/** Saves the admin's templates. Returns false when storage is blocked or full, instead of throwing. */
export function writeTemplates(templates: PolicyTemplate[], storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  try {
    storage.setItem(TEMPLATES_KEY, serializeTemplates(templates))
    return true
  } catch {
    return false
  }
}

/** The admin's own templates saved in this browser. */
export const savedTemplates = () =>
  typeof localStorage === 'undefined' ? [] : loadTemplates(localStorage.getItem(TEMPLATES_KEY))

/** A template by id, from the admin's own or the miniOrange store. */
export function findTemplate(id: string | null, yours: PolicyTemplate[] = savedTemplates()): PolicyTemplate | undefined {
  if (!id) return undefined
  return yours.find((t) => t.id === id) ?? MINIORANGE_TEMPLATES.find((t) => t.id === id)
}
