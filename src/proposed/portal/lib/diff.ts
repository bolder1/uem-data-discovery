import type { PortalConfig, SectionKey } from './types'

export interface ChangeRow {
  area: string
  what: string
  before: string
  after: string
}

const SECTION_LABEL: Record<SectionKey, string> = { catalog: 'App Catalog', requests: 'App Requests', bookmarks: 'Bookmarks', notifications: 'Notifications', chat: 'Chat', files: 'Files', cast: 'Screen share' }
const show = (v: string) => (v.trim() ? `“${v}”` : 'Default')

/** Human-readable before → after rows between two portal configs, grouped by area. */
export function diffConfig(a: PortalConfig, b: PortalConfig): ChangeRow[] {
  const rows: ChangeRow[] = []
  const who = (s: Record<'teacher' | 'student', boolean>) => (s.teacher && s.student ? 'Everyone' : s.teacher ? 'Teachers only' : s.student ? 'Students only' : 'Hidden')
  for (const k of Object.keys(SECTION_LABEL) as SectionKey[]) {
    const on = { teacher: true, student: true }
    const x = who(a.sections[k] ?? on), y = who(b.sections[k] ?? on)
    if (x !== y) rows.push({ area: 'Sections', what: SECTION_LABEL[k], before: x, after: y })
  }
  const ba = a.branding, bb = b.branding
  if (ba.logo !== bb.logo) rows.push({ area: 'Branding', what: 'Logo', before: ba.logo ? 'Custom' : 'Default', after: bb.logo ? 'Custom' : 'Default' })
  if (ba.heading !== bb.heading) rows.push({ area: 'Branding', what: 'Heading', before: show(ba.heading), after: show(bb.heading) })
  if (ba.subheading !== bb.subheading) rows.push({ area: 'Branding', what: 'Subheading', before: show(ba.subheading), after: show(bb.subheading) })
  if (ba.portalName !== bb.portalName) rows.push({ area: 'Branding', what: 'Portal name (macOS)', before: show(ba.portalName), after: show(bb.portalName) })
  if (ba.accent !== bb.accent) rows.push({ area: 'Branding', what: 'Accent colour', before: ba.accent, after: bb.accent })

  const names = (xs: { id: string; name: string }[]) => new Map(xs.map((x) => [x.id, x.name]))
  const listDiff = (area: string, before: Map<string, string>, after: Map<string, string>) => {
    for (const [id, n] of after) if (!before.has(id)) rows.push({ area, what: n, before: '—', after: 'Added' })
    for (const [id, n] of before) if (!after.has(id)) rows.push({ area, what: n, before: 'Listed', after: 'Removed' })
  }
  listDiff('App Catalog', names(a.catalog), names(b.catalog))
  const aud = (x?: string[]) => (!x || x.length !== 1 ? 'Everyone' : x[0] === 'teacher' ? 'Teachers' : 'Students')
  for (const x of b.catalog) {
    const old = a.catalog.find((y) => y.id === x.id)
    if (old && aud(old.audience) !== aud(x.audience)) rows.push({ area: 'App Catalog', what: `${x.name}: who sees it`, before: aud(old.audience), after: aud(x.audience) })
  }
  const featA = a.catalog.filter((x) => x.featured).length, featB = b.catalog.filter((x) => x.featured).length
  if (featA !== featB) rows.push({ area: 'App Catalog', what: 'Featured apps', before: String(featA), after: String(featB) })

  if (JSON.stringify(a.form) !== JSON.stringify(b.form))
    rows.push({ area: 'Request form', what: 'Questions', before: `${a.form.fields.length} (${a.form.fields.filter((f) => f.required).length} required)`, after: `${b.form.fields.length} (${b.form.fields.filter((f) => f.required).length} required)` })

  const bmA = new Map(a.bookmarks.map((x) => [x.id, x.name])), bmB = new Map(b.bookmarks.map((x) => [x.id, x.name]))
  listDiff('Bookmarks', bmA, bmB)
  for (const x of b.bookmarks) {
    const old = a.bookmarks.find((y) => y.id === x.id)
    if (old && JSON.stringify(old) !== JSON.stringify(x)) rows.push({ area: 'Bookmarks', what: x.name, before: 'Previous', after: 'Edited' })
  }
  return rows
}
