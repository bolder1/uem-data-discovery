// UEM revamp → Policies → Create policy. The catalog an admin picks from:
// grouped by what the rule does, never by which old product owned it.
// "Built here" kinds run the shared flow; the others open their existing editor.
import type { Platform, PolicyType } from '@/lib/allPolicies'
import { people, peopleGroups } from './people'
import { inventory } from './deviceInventory'
import { evaluateGroup, seededDeviceGroups } from './deviceGroups'

export type RuleMode = 'Block' | 'Warn' | 'Monitor'

export interface PolicyKind {
  id: string
  label: string
  summary: string
  type: PolicyType
  platforms: Platform[]
  /** Searchable words admins use that aren't in the label. */
  keywords: string
  /** Opens an existing editor instead of the shared flow. */
  editorTo?: string
  /** Not available in the prototype at all yet. */
  soon?: boolean
  /** Offer "only when content matches" (data-aware rules). */
  contentAware?: boolean
  /** Name of the exception switch, when the rule has one. */
  exception?: string
  /** Who it targets: devices (groups of devices) or people (user groups). */
  targets: 'devices' | 'people'
}

export const policyKinds: PolicyKind[] = [
  { id: 'usb', label: 'USB storage', summary: 'Block or watch copying to USB drives', type: 'Device control', platforms: ['Windows', 'macOS'], keywords: 'pen drive removable media disk', exception: 'Allow company-approved drives', targets: 'devices' },
  { id: 'bluetooth', label: 'Bluetooth file transfer', summary: 'Stop files leaving over Bluetooth', type: 'Device control', platforms: ['Windows', 'macOS'], keywords: 'wireless airdrop', targets: 'devices' },
  { id: 'clipboard', label: 'Clipboard', summary: 'Control pasting sensitive text into apps and websites', type: 'Data protection', platforms: ['Windows', 'macOS'], keywords: 'copy paste', contentAware: true, targets: 'devices' },
  { id: 'print', label: 'Printing', summary: 'Control printing of sensitive documents', type: 'Data protection', platforms: ['Windows', 'macOS'], keywords: 'printer', contentAware: true, exception: 'Allow office printers', targets: 'devices' },
  { id: 'screenshot', label: 'Screenshots', summary: 'Block screenshots of managed apps', type: 'Data protection', platforms: ['Windows', 'iOS', 'Android'], keywords: 'screen capture recording', targets: 'devices' },
  { id: 'cloud-upload', label: 'Cloud uploads', summary: 'Control uploads to cloud storage and file-sharing apps', type: 'Cloud access', platforms: ['Cloud'], keywords: 'casb google drive dropbox wetransfer saas', contentAware: true, exception: 'Allow sanctioned company apps', targets: 'people' },
  { id: 'web', label: 'Website categories', summary: 'Block risky or unwanted site categories', type: 'Web', platforms: ['Windows', 'macOS'], keywords: 'url filter gambling malware', targets: 'devices' },
  { id: 'mail', label: 'Outbound email', summary: 'Quarantine external mail carrying sensitive data', type: 'Email', platforms: ['Cloud'], keywords: 'mta smtp attachment', contentAware: true, targets: 'people' },
  { id: 'windows', label: 'Windows settings', summary: 'BitLocker, Defender, updates, kiosk and more', type: 'Device configuration', platforms: ['Windows'], keywords: 'mdm configuration profile', editorTo: '/mdm/windows/policies/new', targets: 'devices' },
  { id: 'apple', label: 'Apple profile', summary: 'Passcode, restrictions, Wi-Fi and more for iPhone, iPad and Mac', type: 'Device configuration', platforms: ['iOS', 'macOS'], keywords: 'mdm ios ipados macos configuration', editorTo: '/mdm/apple/profiles/new', targets: 'devices' },
  { id: 'android', label: 'Android policy', summary: 'Work profile, kiosk and restrictions', type: 'Device configuration', platforms: ['Android'], keywords: 'mdm byod kiosk', soon: true, targets: 'devices' },
  { id: 'scan', label: 'Data scan', summary: 'Find sensitive files in connected storage', type: 'Data scan', platforms: ['Cloud'], keywords: 'discovery dspm s3 sharepoint', editorTo: '/data-discovery/policies/new', targets: 'devices' },
]

export const modeOptions: { value: RuleMode; label: string; note: string }[] = [
  { value: 'Monitor', label: 'Monitor', note: 'Log matches only. Nothing is stopped — use it to see impact first.' },
  { value: 'Warn', label: 'Warn', note: 'Show the user a warning; they can continue with a reason.' },
  { value: 'Block', label: 'Block', note: 'Stop the action and log an incident.' },
]

export const contentTypes = ['Customer PII', 'Financial records', 'National ID', 'Source code', 'Health records']

/** Device groups (with sizes) and user groups to assign to. */
// Device groups and their live sizes come from Devices → Groups, so reach matches that page.
export const deviceTargets = seededDeviceGroups.map((g) => ({ name: g.name, size: evaluateGroup(g).length }))
// User groups and their sizes come from People, so a policy's reach matches the Users page.
export const peopleTargets = peopleGroups.filter((g) => g.id !== 'g-all').map((g) => ({ name: g.name, size: g.members.length }))
export const ALL_USERS = people.length
export const ALL_DEVICES = inventory.length

/** Ready-made starting points (research: Hexnode templates, Jamf Blueprints quick start).
 *  Picking one fills in every step; the admin reviews and adjusts before creating. */
export interface PolicyTemplate {
  id: string
  label: string
  summary: string
  kind: string // PolicyKind id
  mode: RuleMode
  matches?: string[]
  targets: string[] // group names; [] = everyone
  /** Where the recommendation comes from, shown as a small source line. */
  source: string
}

export const policyTemplates: PolicyTemplate[] = [
  { id: 't-finance-usb', label: 'Block USB storage for Finance', summary: 'Stop copying to USB drives on Finance laptops, except company drives.', kind: 'usb', mode: 'Block', targets: ['Finance laptops'], source: 'Common first rule' },
  { id: 't-pii-uploads', label: 'Watch PII going to cloud apps', summary: 'Log uploads of customer PII to any cloud app before deciding to block.', kind: 'cloud-upload', mode: 'Monitor', matches: ['Customer PII'], targets: [], source: 'Start in monitor mode' },
  { id: 't-mail-pii', label: 'Quarantine external mail with PII', summary: 'Hold outbound mail carrying customer PII or national IDs for review.', kind: 'mail', mode: 'Block', matches: ['Customer PII', 'National ID'], targets: [], source: 'DPDP / GDPR' },
  { id: 't-clipboard-code', label: 'Warn on pasting source code', summary: 'Warn engineers who paste source code into websites, including AI chat tools.', kind: 'clipboard', mode: 'Warn', matches: ['Source code'], targets: ['Engineering Macs'], source: 'Generative AI use' },
  { id: 't-print-fin', label: 'Log printing of financial records', summary: 'Keep a record of every printed document with financial data.', kind: 'print', mode: 'Monitor', matches: ['Financial records'], targets: [], source: 'Audit readiness' },
  { id: 't-web-risky', label: 'Block risky website categories', summary: 'Block malware, phishing and gambling sites on every managed computer.', kind: 'web', mode: 'Block', targets: [], source: 'CIS Control 9' },
]
