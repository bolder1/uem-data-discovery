import type { Audience, CatalogApp, Platform } from './types'

/** Minimal RFC-4180 CSV parser: quoted fields, escaped quotes (""), commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let q = false
  const t = text.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"' && t[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') q = false
      else field += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some((x) => x.trim())) rows.push(row)
      row = []
    } else field += c
  }
  row.push(field)
  if (row.some((x) => x.trim())) rows.push(row)
  return rows
}

const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
export const toCsv = (rows: string[][]) => rows.map((r) => r.map(esc).join(',')).join('\n')

export const CATALOG_COLUMNS = ['name', 'publisher', 'category', 'version', 'platforms', 'who_sees_it', 'featured', 'description'] as const

/** Sample rows for the template and the "use sample data" option. */
export const SAMPLE_ROWS: string[][] = [
  ['Khan Academy', 'Khan Academy', 'Learning', '8.3', 'macOS;iPadOS;iOS', 'everyone', 'no', 'Free lessons and practice in maths, science and more.'],
  ['Desmos Graphing', 'Desmos Studio', 'Maths & Science', '7.2', 'iPadOS;iOS', 'students', 'no', 'Graph functions, plot data and explore maths visually.'],
  ['Quizlet', 'Quizlet Inc.', 'Learning', '9.1', 'macOS;iPadOS;iOS', 'students', 'yes', 'Flashcards and study games for any subject.'],
  ['Kahoot!', 'Kahoot! AS', 'Teaching tools', '6.4', 'macOS;iPadOS;iOS', 'everyone', 'no', 'Run quizzes and games in class.'],
  ['Notion', 'Notion Labs', 'Productivity', '3.12', 'macOS;iPadOS;iOS', 'teachers', 'no', 'Notes, plans and shared docs for staff.'],
  ['Figma', 'Figma, Inc.', 'Music & Arts', '124.5', 'macOS', 'everyone', 'no', 'Design and prototype together.'],
]

export function templateCsv() {
  return toCsv([[...CATALOG_COLUMNS], ...SAMPLE_ROWS])
}

export type RowStatus = 'ready' | 'duplicate' | 'error'
export interface ImportRow { line: number; app: CatalogApp | null; status: RowStatus; message?: string; name: string }

const PLATFORM_MAP: Record<string, Platform> = { macos: 'macOS', mac: 'macOS', ipados: 'iPadOS', ipad: 'iPadOS', ios: 'iOS', iphone: 'iOS' }
const AUDIENCE_MAP: Record<string, Audience[] | undefined> = { '': undefined, everyone: undefined, all: undefined, teachers: ['teacher'], teacher: ['teacher'], students: ['student'], student: ['student'] }

/** Turn parsed CSV rows into apps, with a clear status and reason for every row. */
export function rowsToApps(rows: string[][], existing: CatalogApp[]): { rows: ImportRow[]; headerError?: string } {
  if (rows.length === 0) return { rows: [], headerError: 'The file is empty.' }
  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col = (k: string) => header.indexOf(k)
  if (col('name') === -1) return { rows: [], headerError: 'The first row must be the column names, including “name”. Download the template to see the format.' }
  const seen = new Set(existing.map((a) => a.name.trim().toLowerCase()))
  const inFile = new Set<string>()
  const get = (r: string[], k: string) => (col(k) >= 0 ? (r[col(k)] ?? '').trim() : '')

  return {
    rows: rows.slice(1).map((r, i) => {
      const line = i + 2
      const name = get(r, 'name')
      if (!name) return { line, name: '—', app: null, status: 'error', message: 'Name is empty.' }
      const key = name.toLowerCase()
      if (seen.has(key)) return { line, name, app: null, status: 'duplicate', message: 'Already in the catalog. Skipped.' }
      if (inFile.has(key)) return { line, name, app: null, status: 'duplicate', message: 'Listed twice in this file. Skipped.' }
      const rawPlatforms = get(r, 'platforms') || 'macOS'
      const platforms = rawPlatforms.split(/[;|/]/).map((p) => p.trim().toLowerCase()).filter(Boolean)
      const bad = platforms.find((p) => !PLATFORM_MAP[p])
      if (bad) return { line, name, app: null, status: 'error', message: `Unknown platform “${bad}”. Use macOS, iPadOS or iOS.` }
      const who = get(r, 'who_sees_it').toLowerCase()
      if (!(who in AUDIENCE_MAP)) return { line, name, app: null, status: 'error', message: `“${who}” isn’t a valid audience. Use everyone, teachers or students.` }
      inFile.add(key)
      return {
        line,
        name,
        status: 'ready',
        app: {
          id: crypto.randomUUID(),
          name,
          publisher: get(r, 'publisher') || 'Unknown publisher',
          category: get(r, 'category') || 'Other',
          version: get(r, 'version') || '1.0',
          size: '—',
          description: get(r, 'description') || 'Approved by the school.',
          icon: '',
          tint: '#2563EB',
          platforms: Array.from(new Set(platforms.map((p) => PLATFORM_MAP[p]))),
          audience: AUDIENCE_MAP[who],
          featured: /^(yes|y|true|1)$/i.test(get(r, 'featured')),
        },
      }
    }),
  }
}
