// UEM revamp → Incidents → Event explorer. The raw stream every incident is cut
// from: device check-ins and changes, DLP actions, cloud app traffic and mail.
// Most events are routine; the few that became incidents carry the incident id.
// Deterministic: same 80 events on every load, over the 24 hours before the
// prototype's fixed "now" (the same now incidents use).
import { INVENTORY_NOW, inventory } from './deviceInventory'
import { seedIncidents } from './incidents'

export const eventSources = ['Device', 'DLP', 'Cloud', 'Email'] as const
export type EventSource = (typeof eventSources)[number]

export interface RawEvent {
  id: string
  at: string
  source: EventSource
  /** Dotted, machine-style type, e.g. dlp.usb_copy. */
  type: string
  user?: string
  deviceId?: string
  deviceName?: string
  /** Human summary. Matched content is never included. */
  detail: string
  incidentId?: string
}

export const EVENTS_NOW = INVENTORY_NOW

let seed = 1234
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]

const withOwner = inventory.filter((d) => d.owner)
const apps = ['Microsoft 365', 'Slack', 'Google Workspace', 'ChatGPT', 'Notion', 'Canva', 'GitHub', 'Zoom', 'WeTransfer', 'Jira']
const domains = ['brightlane.io', 'vendorhub.net', 'gmail.com', 'outlook.com', 'northwind.com']

type Template = { source: EventSource; type: string; detail: () => string }
const templates: Template[] = [
  { source: 'Device', type: 'device.checkin', detail: () => 'Checked in · no changes' },
  { source: 'Device', type: 'device.checkin', detail: () => 'Checked in · 2 settings applied' },
  { source: 'Device', type: 'device.app_installed', detail: () => `Installed ${pick(['Slack', 'Zoom', 'Chrome', 'Figma', 'VS Code'])}` },
  { source: 'Device', type: 'device.os_updated', detail: () => 'OS update installed' },
  { source: 'Device', type: 'device.command_done', detail: () => `Command done · ${pick(['Restart', 'Install profile', 'Update inventory'])}` },
  { source: 'DLP', type: 'dlp.usb_connected', detail: () => `USB drive connected · ${pick(['SanDisk', 'Kingston', 'Company-encrypted'])}` },
  { source: 'DLP', type: 'dlp.clipboard_paste', detail: () => 'Paste into browser · no sensitive content' },
  { source: 'DLP', type: 'dlp.print', detail: () => `Printed ${Math.ceil(rnd() * 12)} pages · no match` },
  { source: 'DLP', type: 'dlp.file_copy', detail: () => 'File copied to network share · allowed' },
  { source: 'Cloud', type: 'cloud.login', detail: () => `Signed in to ${pick(apps)}` },
  { source: 'Cloud', type: 'cloud.upload', detail: () => `Uploaded ${Math.ceil(rnd() * 40)} MB to ${pick(apps)} · allowed` },
  { source: 'Cloud', type: 'cloud.share_link', detail: () => `Shared a link in ${pick(['Microsoft 365', 'Google Workspace', 'Notion'])} · internal only` },
  { source: 'Email', type: 'email.sent_external', detail: () => `Sent to @${pick(domains)} · no match` },
  { source: 'Email', type: 'email.attachment_scanned', detail: () => `${Math.ceil(rnd() * 3)} attachments scanned · clean` },
]

const incidentEvent = (id: string, source: EventSource, type: string, detail: string): RawEvent | undefined => {
  const inc = seedIncidents.find((i) => i.id === id)
  if (!inc) return undefined
  const dev = inventory.find((d) => d.id === inc.deviceId)
  return { id: '', at: inc.at, source, type, user: inc.user, deviceId: inc.deviceId, deviceName: dev?.name, detail, incidentId: inc.id }
}

const linked = [
  incidentEvent('INC-1042', 'Cloud', 'cloud.upload_blocked', 'Upload to Google Drive (personal) blocked · Customer PII'),
  incidentEvent('INC-1041', 'DLP', 'dlp.usb_copy_blocked', 'Copy to USB drive blocked · Financial records'),
  incidentEvent('INC-1039', 'Email', 'email.quarantined', 'External mail held · Customer PII in attachment'),
  incidentEvent('INC-1038', 'Device', 'device.encryption_off', 'FileVault turned off'),
  incidentEvent('INC-1037', 'DLP', 'dlp.clipboard_warned', 'Paste into web form warned · Source code'),
].filter((e): e is RawEvent => !!e)

const filler: RawEvent[] = Array.from({ length: 80 - linked.length }, () => {
  const t = pick(templates)
  const d = pick(withOwner)
  // Busier in working hours: skew towards the last 12 hours.
  const h = rnd() < 0.65 ? rnd() * 12 : 12 + rnd() * 12
  return {
    id: '',
    at: new Date(EVENTS_NOW.getTime() - h * 3_600_000).toISOString(),
    source: t.source,
    type: t.type,
    user: d.owner?.name,
    deviceId: t.source === 'Email' ? undefined : d.id,
    deviceName: t.source === 'Email' ? undefined : d.name,
    detail: t.detail(),
  }
})

export const seedEvents: RawEvent[] = [...linked, ...filler]
  .sort((a, b) => b.at.localeCompare(a.at))
  .map((e, i) => ({ ...e, id: `EV-${String(90210 - i)}` }))
