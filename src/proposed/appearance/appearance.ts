// Appearance: the admin's own display preferences for the Proposed console.
// One object in the browser, painted onto <html> as a class, data-* attributes and a few CSS
// variables while Proposed is open, and wiped when it closes, so Today never carries any of it.
import { useEffect, useSyncExternalStore } from 'react'

export type AccentId = 'blue' | 'indigo' | 'teal' | 'violet' | 'slate' | 'green'

/** Accents change --brand and --primary only. Red, amber and orange are reserved for status. */
export const ACCENTS: Record<AccentId, { label: string; hsl: string; soft: string; softFg: string }> = {
  blue: { label: 'Blue', hsl: '221 83% 53%', soft: '214 95% 96%', softFg: '221 83% 41%' },
  indigo: { label: 'Indigo', hsl: '239 84% 60%', soft: '226 100% 97%', softFg: '243 75% 46%' },
  teal: { label: 'Teal', hsl: '175 84% 32%', soft: '166 76% 95%', softFg: '176 79% 23%' },
  violet: { label: 'Violet', hsl: '262 83% 58%', soft: '250 100% 97%', softFg: '263 70% 45%' },
  slate: { label: 'Slate', hsl: '215 25% 27%', soft: '210 40% 96%', softFg: '217 33% 17%' },
  green: { label: 'Green', hsl: '142 72% 29%', soft: '138 76% 96%', softFg: '144 61% 20%' },
}

export const TEXT_SIZES = [13, 14, 15, 16] as const
export const PAGE_SIZES = [10, 25, 50] as const
export const DATE_FORMATS = ['d MMM yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy'] as const
export const START_PAGES = [
  { value: '/p', label: 'Home' },
  { value: '/p/devices', label: 'All devices' },
  { value: '/p/mdm/windows/policies', label: 'Windows policies' },
  { value: '/p/portal/approvals', label: 'Portal approvals' },
] as const

export interface Appearance {
  mode: 'light' | 'dark' | 'system'
  accent: AccentId
  sidebar: 'light' | 'tinted'
  density: 'comfortable' | 'compact'
  textSize: (typeof TEXT_SIZES)[number]
  corners: 'rounded' | 'square'
  reduceMotion: boolean
  highContrast: boolean
  underlineLinks: boolean
  safeStatus: boolean
  striped: boolean
  pageSize: (typeof PAGE_SIZES)[number]
  timeZone: string
  dateFormat: (typeof DATE_FORMATS)[number]
  startPage: string
}

export const DEFAULT_APPEARANCE: Appearance = {
  mode: 'light',
  accent: 'blue',
  sidebar: 'light',
  density: 'comfortable',
  textSize: 14,
  corners: 'rounded',
  reduceMotion: false,
  highContrast: false,
  underlineLinks: false,
  safeStatus: false,
  striped: false,
  pageSize: 25,
  timeZone: 'Asia/Kolkata',
  dateFormat: 'd MMM yyyy',
  startPage: '/p',
}

export const APPEARANCE_KEY = 'uem.appearance'

const oneOf = <T,>(allowed: readonly T[]) => (v: unknown): v is T => allowed.includes(v as T)
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'

const VALID: { [K in keyof Appearance]: (v: unknown) => boolean } = {
  mode: oneOf(['light', 'dark', 'system']),
  accent: oneOf(Object.keys(ACCENTS)),
  sidebar: oneOf(['light', 'tinted']),
  density: oneOf(['comfortable', 'compact']),
  textSize: oneOf(TEXT_SIZES),
  corners: oneOf(['rounded', 'square']),
  reduceMotion: isBool,
  highContrast: isBool,
  underlineLinks: isBool,
  safeStatus: isBool,
  striped: isBool,
  pageSize: oneOf(PAGE_SIZES),
  timeZone: (v) => typeof v === 'string' && v.length > 0,
  dateFormat: oneOf(DATE_FORMATS),
  startPage: oneOf(START_PAGES.map((s) => s.value)),
}

/** What is stored, field by field: anything missing or invalid takes its default. */
export function loadAppearance(raw: string | null): Appearance {
  let parsed: unknown
  try {
    parsed = raw ? JSON.parse(raw) : {}
  } catch {
    return { ...DEFAULT_APPEARANCE }
  }
  const out = { ...DEFAULT_APPEARANCE }
  if (parsed && typeof parsed === 'object') {
    for (const key of Object.keys(VALID) as (keyof Appearance)[]) {
      const v = (parsed as Record<string, unknown>)[key]
      if (VALID[key](v)) (out as Record<string, unknown>)[key] = v
    }
  }
  return out
}

export interface AppearanceAttrs {
  className: string[]
  /** dataset keys (camelCase) → value */
  data: Record<string, string>
  /** CSS custom properties → value */
  vars: Record<string, string>
}

export function appearanceAttrs(a: Appearance, systemDark: boolean): AppearanceAttrs {
  const dark = a.mode === 'dark' || (a.mode === 'system' && systemDark)
  const accent = ACCENTS[a.accent]
  const vars: Record<string, string> = {
    '--brand': accent.hsl,
    '--primary': accent.hsl,
    '--ring': accent.hsl,
    '--chart-1': accent.hsl,
    "--app-font-size": `${(a.textSize / 14) * 100}%`,
  }
  if (!dark) {
    vars['--accent'] = accent.soft
    vars['--accent-foreground'] = accent.softFg
    vars['--sidebar-accent'] = accent.soft
    vars['--sidebar-accent-foreground'] = accent.softFg
  }
  return {
    className: dark ? ['dark'] : [],
    data: {
      appearance: 'on',
      density: a.density,
      corners: a.corners,
      sidebar: a.sidebar,
      reduceMotion: String(a.reduceMotion),
      contrast: a.highContrast ? 'high' : 'normal',
      underline: String(a.underlineLinks),
      safeStatus: String(a.safeStatus),
      stripes: String(a.striped),
    },
    vars,
  }
}

/** The parts of an element apply/clear touch. An HTMLElement fits. */
export interface AppliedRoot {
  classList: { add(...c: string[]): void; remove(...c: string[]): void }
  dataset: Record<string, string | undefined>
  style: { setProperty(k: string, v: string): void; removeProperty(k: string): string }
}

const DATA_KEYS = Object.keys(appearanceAttrs(DEFAULT_APPEARANCE, false).data)
const VAR_KEYS = [
  ...new Set([
    ...Object.keys(appearanceAttrs(DEFAULT_APPEARANCE, false).vars),
    ...Object.keys(appearanceAttrs({ ...DEFAULT_APPEARANCE, mode: 'dark' }, true).vars),
  ]),
]

export function clearAppearance(root: AppliedRoot): void {
  root.classList.remove('dark')
  for (const k of DATA_KEYS) delete root.dataset[k]
  for (const k of VAR_KEYS) root.style.removeProperty(k)
}

export function applyAppearance(root: AppliedRoot, a: Appearance, systemDark: boolean): void {
  clearAppearance(root)
  const attrs = appearanceAttrs(a, systemDark)
  if (attrs.className.length) root.classList.add(...attrs.className)
  for (const [k, v] of Object.entries(attrs.data)) root.dataset[k] = v
  for (const [k, v] of Object.entries(attrs.vars)) root.style.setProperty(k, v)
}

export function formatDate(d: Date, a: Pick<Appearance, 'dateFormat' | 'timeZone'>): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: a.timeZone, day: 'numeric', month: 'short', year: 'numeric' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  )
  const num = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: a.timeZone, day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  )
  if (a.dateFormat === 'yyyy-MM-dd') return `${num.year}-${num.month}-${num.day}`
  if (a.dateFormat === 'MM/dd/yyyy') return `${num.month}/${num.day}/${num.year}`
  return `${parts.day} ${parts.month} ${parts.year}`
}

/* --- the store: one value for the whole page, shared by every reader --------------------- */

const listeners = new Set<() => void>()
let current: Appearance | null = null

function read(): Appearance {
  if (!current) {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(APPEARANCE_KEY)
    } catch {
      /* storage blocked */
    }
    current = loadAppearance(raw)
  }
  return current
}

function write(next: Appearance) {
  current = next
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next))
  } catch {
    /* storage blocked: lasts until reload */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useAppearance(): [Appearance, (patch: Partial<Appearance>) => void, () => void] {
  const a = useSyncExternalStore(subscribe, read, () => DEFAULT_APPEARANCE)
  return [a, (patch) => write({ ...read(), ...patch }), () => write({ ...DEFAULT_APPEARANCE })]
}

/** Paints the appearance on <html> while mounted (the Proposed shell) and wipes it on unmount. */
export function useAppliedAppearance(): void {
  const [a] = useAppearance()
  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const paint = () => applyAppearance(root, a, media.matches)
    paint()
    media.addEventListener('change', paint)
    return () => {
      media.removeEventListener('change', paint)
      clearAppearance(root)
    }
  }, [a])
}

/** Where entering the Proposed console lands: the start page picked in Appearance, Home by default. */
export function proposedStartPage(): string {
  try {
    return loadAppearance(localStorage.getItem(APPEARANCE_KEY)).startPage
  } catch {
    return DEFAULT_APPEARANCE.startPage
  }
}
