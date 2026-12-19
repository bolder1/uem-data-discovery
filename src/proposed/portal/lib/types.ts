// Data model for the Self-Service Portal prototype.
// The admin edits a *draft* PortalConfig; Publish turns it into a numbered version;
// each managed device keeps the config snapshot it last synced, and renders that.

export type Platform = 'macOS' | 'iPadOS' | 'iOS'

export type SectionKey = 'catalog' | 'requests' | 'bookmarks' | 'notifications' | 'chat' | 'files' | 'cast'
export const SECTION_KEYS: SectionKey[] = ['catalog', 'requests', 'bookmarks', 'notifications', 'chat', 'files', 'cast']

/** Portal users. The school admin decides what each one sees. */
export type Audience = 'teacher' | 'student'
export const AUDIENCES: Audience[] = ['teacher', 'student']

export interface Branding {
  logo: string | null // data URL; null = default miniOrange mark
  heading: string
  subheading: string
  portalName: string // macOS only: window title + menu bar name
  accent: string // hex
}

export interface CatalogApp {
  id: string
  name: string
  publisher: string
  category: string
  version: string
  size: string
  description: string
  icon: string // emoji placeholder until real icons
  tint: string // hex background for the icon tile
  platforms: Platform[]
  featured?: boolean
  audience?: Audience[] // who sees it; missing = everyone
}

export type FieldType = 'text' | 'textarea' | 'select' | 'checkbox' | 'date'

export interface FormField {
  id: string
  label: string
  type: FieldType
  required: boolean
  helpText?: string
  placeholder?: string
  options?: string[] // select only
  audience?: Audience[] // who is asked; missing = everyone
}

export interface RequestForm {
  id: string
  name: string
  description: string
  fields: FormField[]
}

export interface Bookmark {
  id: string
  name: string
  url: string
  description?: string
  group: string
  icon?: string // key in BOOKMARK_ICONS
  audience?: Audience[] // who sees it; missing = everyone
}

/** How the portal is laid out on every device: side navigation, or one scrolling page. */
export type PortalLayout = 'sidebar' | 'single'

export interface PortalConfig {
  layout: PortalLayout
  sections: Record<SectionKey, Record<Audience, boolean>>
  branding: Branding
  catalog: CatalogApp[]
  form: RequestForm
  bookmarks: Bookmark[]
}

export interface PublishedVersion {
  version: number
  publishedAt: string
  publishedBy: string
  config: PortalConfig
  note: string
}

export interface ManagedDevice {
  id: string
  name: string
  model: string
  platform: Platform
  osVersion: string
  user: string
  userEmail: string
  audience: Audience
  group: string
  syncedVersion: number
  lastSync: string
  online: boolean
}

export type RequestStatus = 'pending' | 'approved' | 'denied'

export interface AppRequest {
  id: string
  appName: string
  inCatalog: boolean
  answers: Record<string, string | boolean>
  fieldsSnapshot: FormField[] // labels as they were when submitted
  deviceId: string
  status: RequestStatus
  createdAt: string
  decidedAt?: string
  decidedBy?: string
  adminNote?: string
  addedToCatalog?: boolean // approved and added to the catalog draft in the same step
}

export interface AuditEntry {
  id: string
  at: string
  who: string
  action: string
}

/** The config one portal user actually gets: sections resolved to on/off for their role. */
export type ViewConfig = Omit<PortalConfig, 'sections'> & { sections: Record<SectionKey, boolean> }

const forAll = (a?: Audience[]) => (x: Audience) => !a || a.length === 0 || a.includes(x)

/** Filter a published config down to what one audience may see. */
export function configFor(c: PortalConfig, who: Audience): ViewConfig {
  return {
    ...c,
    // Sections added after a config was saved count as on until the admin changes them.
    sections: Object.fromEntries(SECTION_KEYS.map((k) => [k, c.sections[k]?.[who] ?? true])) as Record<SectionKey, boolean>,
    catalog: c.catalog.filter((x) => forAll(x.audience)(who)),
    bookmarks: c.bookmarks.filter((x) => forAll(x.audience)(who)),
    form: { ...c.form, fields: c.form.fields.filter((x) => forAll(x.audience)(who)) },
  }
}
