// The Windows Management Policy settings schema. Every setting is defined once
// here; the create flow, the Review list and the detail summaries all render
// from it. See docs/superpowers/specs/2026-12-04-windows-policy-form-design.md.
import { iconFor } from './apps'
import {
  Activity,
  Bug,
  CalendarClock,
  Clock,
  Cloud,
  Database,
  Download,
  FolderLock,
  HardDrive,
  Layers,
  LifeBuoy,
  ListX,
  PauseCircle,
  RotateCcw,
  ScanSearch,
  Server,
  Smartphone,
  Usb,
  UserRound,
  FileBadge,
  KeyRound,
  LayoutGrid,
  Lock,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'

export type CategoryId =
  | 'appCatalog'
  | 'kiosk'
  | 'restrictions'
  | 'osUpdates'
  | 'bitlocker'
  | 'defender'
  | 'passwords'
  | 'certificates'

export type Value = string | number | boolean | string[]

export type ControlKind =
  | 'toggle'
  | 'select'
  | 'multiselect'
  | 'number'
  | 'text'
  | 'chips'
  | 'time'
  | 'checkbox'
  | 'appList'
  | 'certList'
  | 'ruleList'

export interface Option {
  value: string
  label: string
}

/** Show a setting only while another setting in the same category holds one of `in`. */
export interface Condition {
  setting: string
  in: Value[]
}

export interface SettingDef {
  id: string
  label: string
  kind: ControlKind
  options?: Option[]
  unit?: string
  min?: number
  max?: number
  required?: boolean
  advanced?: boolean
  minOs?: 11
  /** One condition, or a list that must all hold. */
  showWhen?: Condition | Condition[]
  help?: string
  warning?: string
  /** The live-form settings (windowsLiveInventory) this setting replaces. */
  liveSource: string[]
}

export interface SectionDef {
  id: string
  title: string
  description?: string
  settings: SettingDef[]
}

export interface CategoryDef {
  id: CategoryId
  label: string
  description: string
  icon: LucideIcon
  sections: SectionDef[]
}

/** A category's values. A setting absent from the record is Not configured. */
export type CategorySettings = Record<string, Value>

export interface WindowsPolicy {
  id: string
  name: string
  description: string
  /** 1 = highest priority. */
  order: number
  enabled: boolean
  categories: Partial<Record<CategoryId, CategorySettings>>
  groupIds: string[]
  audit: { at: string; by: string }
}

export type PolicyStatus = 'active' | 'off' | 'notAssigned'

// ── Option sets ──────────────────────────────────────────────────────────
const o = (...pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }))
const ALLOW_BLOCK = o(['allow', 'Allow'], ['block', 'Block'])
const OFF_ON = o(['off', 'Off'], ['on', 'On'])
const ALLOWED_REQUIRED_DENIED = o(['allowed', 'Allowed'], ['required', 'Required'], ['denied', 'Denied'])
const REQUIRED_OPTIONAL_DENIED = o(['required', 'Required'], ['optional', 'Optional'], ['denied', 'Denied'])
const ENCRYPTION_METHODS = o(
  ['xts128', 'XTS-AES 128-bit'],
  ['xts256', 'XTS-AES 256-bit'],
  ['cbc128', 'AES-CBC 128-bit'],
  ['cbc256', 'AES-CBC 256-bit'],
)
const ENCRYPTION_SCOPE = o(['full', 'Full disk'], ['used', 'Used space only'])
const UPDATE_SOURCE = o(['wu', 'Windows Update (Microsoft)'], ['wsus', 'WSUS (internal server)'])
const REBOOT_RULE = o(
  ['afterDeadline', 'Restart automatically after the deadline'],
  ['afterGrace', 'Wait for the deadline and grace period'],
)
const THREAT_ACTIONS = o(
  ['clean', 'Clean'],
  ['quarantine', 'Quarantine'],
  ['remove', 'Remove'],
  ['allow', 'Allow'],
  ['userDefined', 'Let the user decide'],
  ['block', 'Block'],
)
const OFF_AUDIT_BLOCK = o(['off', 'Off'], ['audit', 'Audit mode'], ['block', 'Block'])
const DEFENDER_CHANNELS = o(
  ['default', 'Defender default'],
  ['beta', 'Beta'],
  ['preview', 'Current channel (preview)'],
  ['staged', 'Current channel (staged)'],
  ['broad', 'Current channel (broad)'],
  ['critical', 'Critical: time delay'],
)
const WEEKDAYS = o(
  ['everyday', 'Every day'],
  ['sun', 'Sunday'],
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
)

/** Windows apps this prototype can add to a policy (Store + MSI), with their real logos. */
export interface WindowsApp {
  id: string
  name: string
  publisher: string
  source: 'Store' | 'MSI'
  iconUrl: string
}
export const WINDOWS_APPS: WindowsApp[] = [
  { id: 'outlook', name: 'Outlook for Windows', publisher: 'Microsoft Corporation', source: 'Store', iconUrl: iconFor('com.microsoft.Office.Outlook', '') },
  { id: 'teams', name: 'Microsoft Teams', publisher: 'Microsoft Corporation', source: 'Store', iconUrl: iconFor('com.microsoft.skype.teams', '') },
  { id: 'word', name: 'Microsoft Word', publisher: 'Microsoft Corporation', source: 'Store', iconUrl: iconFor('com.microsoft.Office.Word', '') },
  { id: 'excel', name: 'Microsoft Excel', publisher: 'Microsoft Corporation', source: 'Store', iconUrl: iconFor('com.microsoft.Office.Excel', '') },
  { id: 'slack', name: 'Slack', publisher: 'Slack Technologies Inc.', source: 'Store', iconUrl: iconFor('com.tinyspeck.chatlyio', '') },
  { id: 'zoom', name: 'Zoom Workplace', publisher: 'Zoom Communications, Inc.', source: 'Store', iconUrl: '/app-icons/zoom.svg' },
  { id: 'firefox', name: 'Mozilla Firefox', publisher: 'Mozilla', source: 'Store', iconUrl: '/app-icons/firefox.svg' },
  { id: 'chrome', name: 'Google Chrome', publisher: 'Google LLC', source: 'MSI', iconUrl: '/app-icons/chrome.svg' },
  { id: '7zip', name: '7-Zip', publisher: 'Igor Pavlov', source: 'MSI', iconUrl: '/app-icons/7zip.svg' },
  { id: 'vlc', name: 'VLC media player', publisher: 'VideoLAN', source: 'MSI', iconUrl: '/app-icons/vlc.svg' },
  { id: 'notepadpp', name: 'Notepad++', publisher: 'Notepad++ Team', source: 'MSI', iconUrl: '/app-icons/notepadpp.svg' },
  { id: 'go', name: 'Go Programming Language amd64 go1.24.13', publisher: 'go.dev', source: 'MSI', iconUrl: '/app-icons/go.svg' },
]
export const windowsApp = (id: string) => WINDOWS_APPS.find((a) => a.id === id)
const APP_OPTIONS = WINDOWS_APPS.map((a) => ({ value: a.id, label: a.name }))

// The seven-row recovery block BitLocker repeats per drive. `p` prefixes ids,
// `live` is the live tab name, `when` gates the whole block.
function recovery(p: string, live: 'System' | 'Fixed', when?: Condition): SettingDef[] {
  const w = (extra?: Condition): Condition | Condition[] | undefined =>
    when && extra ? [when, extra] : (when ?? extra)
  return [
    { id: `${p}Dra`, label: 'Certificate-based data recovery agent', kind: 'toggle', options: ALLOW_BLOCK, showWhen: w(), liveSource: [`BitLocker / ${live} / Recovery: certificate-based DRA`] },
    { id: `${p}Password`, label: '48-digit recovery password', kind: 'select', options: REQUIRED_OPTIONAL_DENIED, showWhen: w(), liveSource: [`BitLocker / ${live} / Recovery: 48-digit recovery password`] },
    { id: `${p}Key`, label: '256-bit recovery key', kind: 'select', options: REQUIRED_OPTIONAL_DENIED, showWhen: w(), liveSource: [`BitLocker / ${live} / Recovery: 256-bit recovery key`] },
    { id: `${p}Wizard`, label: 'Recovery options in the BitLocker setup wizard', kind: 'toggle', options: o(['show', 'Show'], ['hide', 'Hide']), showWhen: w(), liveSource: [`BitLocker / ${live} / Recovery: options in setup wizard`] },
    { id: `${p}Backup`, label: 'Back up recovery information to AD / Microsoft Entra ID', kind: 'toggle', options: ALLOW_BLOCK, showWhen: w(), liveSource: [`BitLocker / ${live} / Recovery: back up to AD / Entra ID`] },
    { id: `${p}BackupInfo`, label: 'What to store in the directory', kind: 'select', options: o(['passwordsAndKeys', 'Recovery passwords and key packages'], ['passwords', 'Recovery passwords only']), showWhen: w({ setting: `${p}Backup`, in: ['allow'] }), liveSource: [`BitLocker / ${live} / Recovery: information to store in directory`] },
    { id: `${p}BackupBlock`, label: 'Before turning on BitLocker', kind: 'select', options: o(['block', 'Wait until the backup succeeds'], ['dontWait', "Don't wait for the backup"]), showWhen: w({ setting: `${p}Backup`, in: ['allow'] }), liveSource: [`BitLocker / ${live} / Recovery: backup status before enabling`] },
  ]
}

const STARTUP_LIVE = [
  'BitLocker / System / Startup: without a compatible TPM',
  'BitLocker / System / Startup: TPM only',
  'BitLocker / System / Startup: TPM and PIN',
  'BitLocker / System / Startup: TPM and USB startup key',
  'BitLocker / System / Startup: TPM, USB startup key and PIN',
]
const CUSTOM_STARTUP: Condition = { setting: 'osStartup', in: ['custom'] }

const NETWORK_ON: Condition = { setting: 'networkMode', in: ['audit', 'block'] }
const RANSOMWARE_ON: Condition = { setting: 'ransomware', in: ['block', 'audit', 'blockDisk', 'auditDisk'] }
const KIOSK_BROWSER: Condition = { setting: 'appType', in: ['browser'] }
const WSUS: Condition = { setting: 'source', in: ['wsus'] }

// ── Categories ───────────────────────────────────────────────────────────
export const CATEGORIES: CategoryDef[] = [
  {
    id: 'appCatalog',
    label: 'App Catalog',
    description: 'Store apps and MSI packages to install on devices.',
    icon: LayoutGrid,
    sections: [
      {
        id: 'apps',
        title: 'Apps',
        settings: [
          { id: 'apps', label: 'Apps to install', kind: 'appList', options: APP_OPTIONS, liveSource: ['App Catalog / Store apps', 'App Catalog / MSI packages'] },
        ],
      },
    ],
  },
  {
    id: 'kiosk',
    label: 'Kiosk',
    description: 'Lock devices to a browser or a single app.',
    icon: MonitorSmartphone,
    sections: [
      {
        id: 'kiosk',
        title: 'Kiosk mode',
        settings: [
          { id: 'logonNames', label: 'User logon names', kind: 'chips', required: true, help: 'Accounts that sign in to the kiosk.', liveSource: ['Kiosk / User logon names'] },
          { id: 'appType', label: 'Kiosk runs', kind: 'select', required: true, options: o(['browser', 'Kiosk Browser'], ['singleApp', 'A single app from App Catalog']), liveSource: ['Kiosk / Application type'] },
          { id: 'url', label: 'Default URL', kind: 'text', required: true, showWhen: KIOSK_BROWSER, liveSource: ['Kiosk / Kiosk Browser default URL'] },
          { id: 'blockedUrls', label: 'Blocked URLs', kind: 'chips', showWhen: KIOSK_BROWSER, liveSource: ['Kiosk / Kiosk Browser blocked URLs'] },
          { id: 'navButtons', label: 'Navigation buttons', kind: 'toggle', options: ALLOW_BLOCK, showWhen: KIOSK_BROWSER, liveSource: ['Kiosk / Kiosk Browser navigation buttons'] },
          { id: 'app', label: 'App', kind: 'select', required: true, options: APP_OPTIONS, showWhen: { setting: 'appType', in: ['singleApp'] }, help: "Only apps in this policy's App Catalog can be chosen.", liveSource: [] },
        ],
      },
    ],
  },
  {
    id: 'restrictions',
    label: 'Device Restrictions',
    description: 'Camera, storage and wireless access.',
    icon: SlidersHorizontal,
    sections: [
      {
        id: 'hardware',
        title: 'Hardware and connectivity',
        description: 'Agent-based controls for the same hardware are under Data Loss Prevention.',
        settings: [
          { id: 'camera', label: 'Camera', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Device Functionalities / Camera'] },
          { id: 'removableWrite', label: 'Write to removable storage', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Device Functionalities / Removable storage write access'] },
          { id: 'wifi', label: 'Wi-Fi', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Device Functionalities / Wi-Fi'] },
          { id: 'hotspot', label: 'Wi-Fi hotspot / internet sharing', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Device Functionalities / Wi-Fi hotspot'] },
          { id: 'bluetooth', label: 'Bluetooth discoverability', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Device Functionalities / Bluetooth discoverability'] },
        ],
      },
    ],
  },
  {
    id: 'osUpdates',
    label: 'OS Updates',
    description: 'How and when Windows updates install and restart.',
    icon: RefreshCw,
    sections: [
      {
        id: 'install',
        title: 'How updates install',
        description: 'The update behaviour every device in this policy follows.',
        settings: [
          { id: 'autoUpdate', label: 'Automatic updates', kind: 'select', options: o(['notify', 'Notify before downloading'], ['autoNotify', 'Install automatically and notify to restart'], ['scheduled', 'Install automatically at the scheduled time'], ['forced', 'Install and restart without asking'], ['off', 'Turn off automatic updates']), liveSource: ['OS Patch / General / Allow auto update'] },
          { id: 'branch', label: 'Release channel', kind: 'select', options: o(['ga', 'General Availability Channel (stable)'], ['releasePreview', 'Release Preview'], ['beta', 'Beta'], ['dev', 'Dev']), liveSource: ['OS Patch / General / Branch readiness level'] },
          { id: 'excludeDrivers', label: 'Driver updates', kind: 'toggle', options: o(['include', 'Include'], ['exclude', 'Exclude']), liveSource: ['OS Patch / General / Exclude driver updates'] },
          { id: 'detectionHours', label: 'Check for updates every', kind: 'number', unit: 'hours', min: 1, max: 22, advanced: true, liveSource: ['OS Patch / General / Update detection frequency'] }, // ⚠ verify against live
          { id: 'hideUi', label: 'Windows Update settings page', kind: 'toggle', options: o(['allow', 'Show'], ['block', 'Hide']), advanced: true, liveSource: ['OS Patch / General / Disable Windows Update UI access'] },
          { id: 'blockPause', label: 'Let users pause updates', kind: 'toggle', options: ALLOW_BLOCK, advanced: true, liveSource: ['OS Patch / General / Disable pause updates access'] },
          { id: 'safeguards', label: 'Windows Update safeguard holds', kind: 'toggle', options: o(['keep', 'Keep (recommended)'], ['disable', 'Turn off']), advanced: true, warning: 'Devices may get updates Microsoft has held back for known issues.', liveSource: ['OS Patch / Failure / Disable WUfB safeguards'] },
        ],
      },
      {
        id: 'version',
        title: 'Windows version',
        description: 'Hold devices on one Windows release instead of moving to the latest.',
        settings: [
          { id: 'targetProduct', label: 'Target product version', kind: 'select', options: o(['win10', 'Windows 10'], ['win11', 'Windows 11']), liveSource: ['OS Patch / General / Target product version'] },
          { id: 'targetRelease', label: 'Target release version', kind: 'text', help: 'For example 24H2.', showWhen: { setting: 'targetProduct', in: ['win10', 'win11'] }, liveSource: ['OS Patch / General / Target release version'] },
        ],
      },
      {
        id: 'source',
        title: 'Update source',
        description: 'Where devices download updates from.',
        settings: [
          { id: 'source', label: 'Get updates from', kind: 'select', options: UPDATE_SOURCE, liveSource: ['OS Patch / General / Allow update service'] },
          { id: 'serviceUrl', label: 'WSUS server URL', kind: 'text', required: true, showWhen: WSUS, liveSource: ['OS Patch / General / Update service URL'] },
          { id: 'qualitySource', label: 'Quality updates from', kind: 'select', options: UPDATE_SOURCE, advanced: true, showWhen: WSUS, liveSource: ['OS Patch / General / Update source for quality updates'] },
          { id: 'featureSource', label: 'Feature updates from', kind: 'select', options: UPDATE_SOURCE, advanced: true, showWhen: WSUS, liveSource: ['OS Patch / General / Update source for feature updates'] },
          { id: 'driverSource', label: 'Driver updates from', kind: 'select', options: UPDATE_SOURCE, advanced: true, showWhen: [WSUS, { setting: 'excludeDrivers', in: ['include'] }], liveSource: ['OS Patch / General / Update source for driver updates'] },
        ],
      },
      {
        id: 'schedule',
        title: 'Install schedule',
        description: 'When updates install. Used when Automatic updates is set to install at the scheduled time.',
        settings: [
          { id: 'installDay', label: 'Install on', kind: 'select', options: WEEKDAYS, showWhen: { setting: 'autoUpdate', in: ['scheduled'] }, liveSource: ['OS Patch / Scheduler / Scheduled install day'] },
          { id: 'installTime', label: 'Install at', kind: 'time', showWhen: { setting: 'autoUpdate', in: ['scheduled'] }, liveSource: ['OS Patch / Scheduler / Scheduled install time'] },
          { id: 'weeks', label: 'Which weeks', kind: 'multiselect', options: o(['every', 'Every week'], ['first', '1st week'], ['second', '2nd week'], ['third', '3rd week'], ['fourth', '4th week']), showWhen: { setting: 'autoUpdate', in: ['scheduled'] }, liveSource: ['OS Patch / Scheduler / Scheduled install every week', 'OS Patch / Scheduler / Scheduled install first week', 'OS Patch / Scheduler / Scheduled install second week', 'OS Patch / Scheduler / Scheduled install third week', 'OS Patch / Scheduler / Scheduled install fourth week'] },
        ],
      },
      {
        id: 'activeHours',
        title: 'Active hours',
        description: "Devices won't restart for updates during these hours.",
        settings: [
          { id: 'activeStart', label: 'Active hours start', kind: 'time', liveSource: ['OS Patch / Scheduler / Active hours start'] },
          { id: 'activeEnd', label: 'Active hours end', kind: 'time', liveSource: ['OS Patch / Scheduler / Active hours end'] },
          { id: 'activeMax', label: 'Longest active-hours range', kind: 'number', unit: 'hours', min: 8, max: 18, advanced: true, liveSource: ['OS Patch / Scheduler / Active hours max range'] },
        ],
      },
      {
        id: 'defer',
        title: 'Defer and pause',
        description: 'Hold updates back for a while after Microsoft releases them.',
        settings: [
          { id: 'deferQuality', label: 'Defer quality updates', kind: 'number', unit: 'days', max: 30, liveSource: ['OS Patch / Scheduler / Defer quality updates period'] },
          { id: 'deferFeature', label: 'Defer feature updates', kind: 'number', unit: 'days', max: 365, liveSource: ['OS Patch / Scheduler / Defer feature updates period'] },
          { id: 'pauseQuality', label: 'Pause quality updates', kind: 'toggle', options: o(['running', 'Not paused'], ['paused', 'Paused for 35 days']), liveSource: ['OS Patch / General / Pause quality updates'] },
          { id: 'pauseFeature', label: 'Pause feature updates', kind: 'toggle', options: o(['running', 'Not paused'], ['paused', 'Paused for 60 days']), liveSource: ['OS Patch / General / Pause feature updates'] },
        ],
      },
      {
        id: 'restarts',
        title: 'Deadlines and restarts',
        description: 'How long users get before updates are forced, and how restarts are handled.',
        settings: [
          { id: 'deadlineQuality', label: 'Quality update deadline', kind: 'number', unit: 'days', max: 30, liveSource: ['OS Patch / Scheduler / Deadline for quality updates'] },
          { id: 'deadlineFeature', label: 'Feature update deadline', kind: 'number', unit: 'days', max: 30, liveSource: ['OS Patch / Scheduler / Deadline for feature updates'] },
          { id: 'graceQuality', label: 'Grace period (quality)', kind: 'number', unit: 'days', max: 7, liveSource: ['OS Patch / Scheduler / Deadline grace period'] },
          { id: 'graceFeature', label: 'Grace period (feature)', kind: 'number', unit: 'days', max: 7, liveSource: ['OS Patch / Scheduler / Deadline grace period for feature updates'] },
          { id: 'rebootQuality', label: 'Restart after a quality update', kind: 'select', options: REBOOT_RULE, liveSource: ['OS Patch / Failure / No auto reboot until grace period (quality)'] },
          { id: 'rebootFeature', label: 'Restart after a feature update', kind: 'select', options: REBOOT_RULE, liveSource: ['OS Patch / Failure / No auto reboot until grace period (feature)'] },
          { id: 'restartNotify', label: 'Warn before an automatic restart', kind: 'select', options: o(['15', '15 minutes'], ['30', '30 minutes'], ['60', '1 hour'], ['120', '2 hours'], ['240', '4 hours']), liveSource: ['OS Patch / Restart / Auto restart notification schedule'] },
          { id: 'snooze', label: 'Let users snooze a restart for', kind: 'select', options: o(['1', '1 day'], ['2', '2 days'], ['3', '3 days']), liveSource: ['OS Patch / Restart / Engaged restart snooze schedule'] }, // ⚠ verify against live
        ],
      },
    ],
  },
  {
    id: 'bitlocker',
    label: 'BitLocker',
    description: 'Drive encryption and recovery.',
    icon: Lock,
    sections: [
      {
        id: 'general',
        title: 'General',
        settings: [
          { id: 'enforce', label: 'Enforce device encryption', kind: 'toggle', options: OFF_ON, liveSource: ['BitLocker / System / Enforce device encryption'] },
          { id: 'warnOther', label: 'Warn about other disk encryption', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['BitLocker / General / Allow warning for other disk encryption'] },
          { id: 'standardUser', label: 'Standard users can encrypt', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['BitLocker / General / Allow standard user encryption'] },
          { id: 'orgId', label: 'Organization identifier', kind: 'text', liveSource: ['BitLocker / General / Organization identifier'] },
          { id: 'secondaryIds', label: 'Secondary identifiers', kind: 'chips', advanced: true, liveSource: ['BitLocker / General / Secondary identifiers'] },
        ],
      },
      {
        id: 'os',
        title: 'Operating system drive',
        settings: [
          { id: 'osMethod', label: 'Encryption method', kind: 'select', options: ENCRYPTION_METHODS, liveSource: ['BitLocker / General / Encryption method for OS drives'] },
          { id: 'osScope', label: 'Encrypt', kind: 'select', options: ENCRYPTION_SCOPE, liveSource: ['BitLocker / System / Encryption scope'] },
          { id: 'osStartup', label: 'Startup authentication', kind: 'select', options: o(['tpm', 'TPM only'], ['tpmPin', 'TPM + PIN'], ['tpmUsb', 'TPM + USB startup key'], ['tpmPinUsb', 'TPM + PIN + USB startup key'], ['custom', 'Custom']), help: 'Custom lets you allow several methods at once.', liveSource: STARTUP_LIVE },
          { id: 'noTpm', label: 'Allow BitLocker without a compatible TPM', kind: 'toggle', options: ALLOW_BLOCK, showWhen: CUSTOM_STARTUP, liveSource: [STARTUP_LIVE[0]] },
          { id: 'tpmOnly', label: 'TPM only', kind: 'select', options: ALLOWED_REQUIRED_DENIED, showWhen: CUSTOM_STARTUP, liveSource: [STARTUP_LIVE[1]] },
          { id: 'tpmPin', label: 'TPM + PIN', kind: 'select', options: ALLOWED_REQUIRED_DENIED, showWhen: CUSTOM_STARTUP, liveSource: [STARTUP_LIVE[2]] },
          { id: 'tpmUsb', label: 'TPM + USB startup key', kind: 'select', options: ALLOWED_REQUIRED_DENIED, showWhen: CUSTOM_STARTUP, liveSource: [STARTUP_LIVE[3]] },
          { id: 'tpmPinUsb', label: 'TPM + PIN + USB startup key', kind: 'select', options: ALLOWED_REQUIRED_DENIED, showWhen: CUSTOM_STARTUP, liveSource: [STARTUP_LIVE[4]] },
        ],
      },
      {
        id: 'osRecovery',
        title: 'Operating system drive recovery',
        settings: recovery('os', 'System'),
      },
      {
        id: 'fixed',
        title: 'Fixed drives',
        settings: [
          { id: 'fixedEnforce', label: 'Enforce fixed drive encryption', kind: 'toggle', options: OFF_ON, liveSource: ['BitLocker / Fixed / Enforce fixed drives encryption'] },
          { id: 'fixedMethod', label: 'Encryption method', kind: 'select', options: ENCRYPTION_METHODS, liveSource: ['BitLocker / General / Encryption method for fixed drives'] },
          { id: 'fixedScope', label: 'Encrypt', kind: 'select', options: ENCRYPTION_SCOPE, liveSource: ['BitLocker / Fixed / Encryption scope'] },
          { id: 'fixedRecoveryMode', label: 'Recovery', kind: 'toggle', options: o(['same', 'Same as operating system drive'], ['custom', 'Set separately']), liveSource: [] },
          ...recovery('fixed', 'Fixed', { setting: 'fixedRecoveryMode', in: ['custom'] }),
        ],
      },
      {
        id: 'removable',
        title: 'Removable drives',
        settings: [
          { id: 'removableMethod', label: 'Encryption method', kind: 'select', options: ENCRYPTION_METHODS, liveSource: ['BitLocker / General / Encryption method for removable drives'] },
          { id: 'removableType', label: 'Encrypt', kind: 'select', options: ENCRYPTION_SCOPE, liveSource: ['BitLocker / Removable / Encryption type'] },
          { id: 'otherOrgWrite', label: 'Write to drives encrypted by another organization', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['BitLocker / Removable / Write access to devices from another organization'] },
          { id: 'userApply', label: 'Users can turn on BitLocker', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['BitLocker / Removable / Allow users to apply BitLocker'] },
          { id: 'userSuspend', label: 'Users can suspend or decrypt', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['BitLocker / Removable / Allow users to suspend and decrypt'] },
        ],
      },
    ],
  },
  {
    id: 'defender',
    label: 'Defender',
    description: 'Antivirus scanning, network protection and updates.',
    icon: ShieldCheck,
    sections: [
      {
        id: 'realtime',
        title: 'Real-time protection',
        settings: [
          { id: 'realtime', label: 'Real-time file scanning', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Defender / Monitoring / Real-time file scanning'] },
          { id: 'behavior', label: 'Watch for suspicious behaviour', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Defender / Monitoring / Watch for suspicious behavior'] },
          { id: 'downloads', label: 'Scan downloads and email attachments', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Defender / Monitoring / Scan downloads and email attachments'] },
          { id: 'scripts', label: 'Scan scripts before they run', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Defender / Monitoring / Scan scripts before they run'] },
          { id: 'direction', label: 'Scan direction', kind: 'select', options: o(['both', 'Incoming and outgoing files (recommended)'], ['incoming', 'Incoming files only'], ['outgoing', 'Outgoing files only']), liveSource: ['Defender / Monitoring / Real-time scan direction'] },
          { id: 'securityApp', label: 'Windows Security app', kind: 'toggle', options: o(['allow', 'Show'], ['block', 'Hide']), advanced: true, liveSource: ['Defender / Behavior / Show Windows Security app'] },
          { id: 'fingerprints', label: 'Generate file fingerprints', kind: 'toggle', options: ALLOW_BLOCK, advanced: true, liveSource: ['Defender / Behavior / Generate file fingerprints'] },
        ],
      },
      {
        id: 'scans',
        title: 'Scheduled scans',
        settings: [
          { id: 'scanType', label: 'Scan type', kind: 'select', options: o(['quick', 'Quick scan'], ['full', 'Full scan']), liveSource: ['Defender / Scheduled / Scan type'] },
          { id: 'scanDay', label: 'Scan on', kind: 'select', options: [...WEEKDAYS, { value: 'never', label: 'Never' }], liveSource: ['Defender / Scheduled / Scan day'] },
          { id: 'scanTime', label: 'Scan at', kind: 'time', liveSource: ['Defender / Scheduled / Scan start time'] },
          { id: 'quickTime', label: 'Daily quick scan at', kind: 'time', showWhen: { setting: 'scanType', in: ['full'] }, help: 'A quick scan between full scans.', liveSource: ['Defender / Scheduled / Daily quick scan time'] },
          { id: 'catchQuick', label: 'Catch up on missed quick scans', kind: 'checkbox', liveSource: ['Defender / Scheduled / Catch up on missed quick scan'] },
          { id: 'catchFull', label: 'Catch up on missed full scans', kind: 'checkbox', liveSource: ['Defender / Scheduled / Catch up on missed full scan'] },
          { id: 'inactivityDays', label: 'Force a scan after inactivity', kind: 'number', unit: 'days', max: 60, liveSource: ['Defender / Scheduled / Force scan after inactivity'] },
          { id: 'randomize', label: 'Randomize the scan start', kind: 'checkbox', liveSource: ['Defender / Scheduled / Randomize scheduled scan start'] },
          { id: 'window', label: 'Within', kind: 'number', unit: 'hours', min: 1, max: 23, showWhen: { setting: 'randomize', in: [true] }, liveSource: ['Defender / Scheduled / Scheduled scan window'] },
          { id: 'cpu', label: 'CPU use during scans', kind: 'select', options: o(['low', 'Low'], ['balanced', 'Balanced'], ['high', 'High']), advanced: true, liveSource: ['Defender / Behavior / CPU usage profile'] },
          { id: 'scanCompressed', label: 'Scan compressed files', kind: 'checkbox', advanced: true, liveSource: ['Defender / Behavior / Scan compressed files'] },
          { id: 'compressedDepth', label: 'Max folder depth in compressed files', kind: 'number', advanced: true, showWhen: { setting: 'scanCompressed', in: [true] }, liveSource: ['Defender / Behavior / Max folder depth in compressed files'] },
          { id: 'compressedSize', label: 'Max compressed file size', kind: 'number', unit: 'MB', advanced: true, showWhen: { setting: 'scanCompressed', in: [true] }, liveSource: ['Defender / Behavior / Max compressed file size'] },
          { id: 'scanShared', label: 'Scan shared files', kind: 'toggle', options: ALLOW_BLOCK, advanced: true, liveSource: ['Defender / Behavior / Scan shared files'] },
          { id: 'scanSharedDrives', label: 'Scan shared drives in full scans', kind: 'toggle', options: ALLOW_BLOCK, advanced: true, liveSource: ['Defender / Behavior / Scan shared drives during full scan'] },
          { id: 'scanUsb', label: 'Scan USB and external drives in full scans', kind: 'toggle', options: ALLOW_BLOCK, advanced: true, liveSource: ['Defender / Behavior / Scan USB and external drives during full scan'] },
        ],
      },
      {
        id: 'threats',
        title: 'Threats',
        settings: [
          { id: 'actionLow', label: 'Low severity', kind: 'select', options: THREAT_ACTIONS, liveSource: ['Defender / Threats / Action for low severity'] },
          { id: 'actionMedium', label: 'Medium severity', kind: 'select', options: THREAT_ACTIONS, liveSource: ['Defender / Threats / Action for medium severity'] },
          { id: 'actionHigh', label: 'High severity', kind: 'select', options: THREAT_ACTIONS, liveSource: ['Defender / Threats / Action for high severity'] },
          { id: 'actionSevere', label: 'Severe', kind: 'select', options: THREAT_ACTIONS, liveSource: ['Defender / Threats / Action for severe severity'] },
          { id: 'asrRules', label: 'Attack surface reduction rules', kind: 'ruleList', liveSource: ['Defender / Threats / Attack surface reduction rules'] },
          { id: 'asrExclusions', label: 'ASR exclusions', kind: 'chips', liveSource: ['Defender / Threats / ASR exclusions'] },
          { id: 'pua', label: 'Potentially unwanted apps', kind: 'select', options: OFF_AUDIT_BLOCK, liveSource: ['Defender / Threats / PUA protection'] },
          { id: 'quarantineDays', label: 'Keep quarantined files for', kind: 'number', unit: 'days', max: 90, liveSource: ['Defender / Threats / Quarantine retention period'] },
        ],
      },
      {
        id: 'ransomware',
        title: 'Ransomware & brute force',
        settings: [
          { id: 'ransomware', label: 'Protect sensitive folders', kind: 'select', options: o(['off', 'Off'], ['audit', 'Audit mode'], ['block', 'Block'], ['auditDisk', 'Audit disk changes only'], ['blockDisk', 'Block disk changes only']), liveSource: ['Defender / Threats / Protect sensitive folders'] },
          { id: 'allowedApps', label: 'Allowed applications', kind: 'chips', showWhen: RANSOMWARE_ON, liveSource: ['Defender / Threats / Allowed applications'] },
          { id: 'protectedFolders', label: 'Protected folders', kind: 'chips', showWhen: RANSOMWARE_ON, liveSource: ['Defender / Threats / Protected folders'] },
          { id: 'remoteEncryption', label: 'Protect against remote encryption', kind: 'select', options: o(['default', 'Use Defender default'], ['audit', 'Audit mode'], ['block', 'Block'], ['off', 'Off']), liveSource: ['Defender / Threats / Protect against remote encryption'] },
          { id: 'bruteForce', label: 'Brute-force protection', kind: 'select', options: o(['default', 'Use Defender default'], ['audit', 'Audit mode'], ['block', 'Block'], ['off', 'Off']), liveSource: ['Defender / Threats / Brute-force protection'] },
        ],
      },
      {
        id: 'exclusions',
        title: 'Exclusions',
        settings: [
          { id: 'excludeFolders', label: 'Folders', kind: 'chips', liveSource: ['Defender / Behavior / Exclude folders'] },
          { id: 'excludeTypes', label: 'File types', kind: 'chips', liveSource: ['Defender / Behavior / Exclude file types'] },
          { id: 'excludeApps', label: 'Applications', kind: 'chips', liveSource: ['Defender / Behavior / Exclude applications'] },
          { id: 'mdmOnlyExclusions', label: 'Only MDM can change exclusions', kind: 'toggle', options: o(['on', 'Yes'], ['off', 'No']), liveSource: ['Defender / Behavior / Only MDM write access to exclusions'] },
          { id: 'adminReadExclusions', label: 'Administrators can view exclusions', kind: 'checkbox', liveSource: ['Defender / Behavior / Read access for administrators'] },
        ],
      },
      {
        id: 'cloud',
        title: 'Cloud & network',
        settings: [
          { id: 'cloudOn', label: 'Cloud protection', kind: 'toggle', options: OFF_ON, liveSource: ['Defender / Cloud / Enable cloud protection'] },
          { id: 'cloudLevel', label: 'Protection level', kind: 'select', options: o(['default', 'Defender default'], ['moderate', 'Moderate'], ['high', 'High'], ['highPlus', 'High+'], ['zeroTolerance', 'Zero tolerance']), showWhen: { setting: 'cloudOn', in: ['on'] }, liveSource: ['Defender / Cloud / Protection level'] },
          { id: 'samples', label: 'Share threat samples with Microsoft', kind: 'select', options: o(['safe', 'Send safe samples automatically'], ['all', 'Send all samples automatically'], ['ask', 'Always ask'], ['never', 'Never send']), liveSource: ['Defender / Cloud / Threat sample sharing'] },
          { id: 'cloudWait', label: 'Wait for a cloud verdict for up to', kind: 'number', unit: 'seconds', max: 50, liveSource: ['Defender / Cloud / Wait time for cloud response'] },
          { id: 'networkMode', label: 'Network protection', kind: 'select', options: OFF_AUDIT_BLOCK, liveSource: ['Defender / Cloud / Network threat protection'] },
          { id: 'reputation', label: 'Threat reputation service', kind: 'select', options: o(['standard', 'Standard'], ['strict', 'Strict']), showWhen: NETWORK_ON, liveSource: ['Defender / Cloud / Threat reputation service'] },
          { id: 'inspect', label: 'Inspect traffic', kind: 'multiselect', showWhen: NETWORK_ON, options: o(['incoming', 'Incoming connections'], ['udp', 'UDP'], ['dnsUdp', 'DNS over UDP'], ['dnsTcp', 'DNS over TCP'], ['http', 'HTTP'], ['https', 'HTTPS'], ['smtp', 'Email (SMTP)'], ['ssh', 'SSH'], ['rdp', 'Remote Desktop (RDP)'], ['ftp', 'FTP']), liveSource: ['Defender / Cloud / Inspect incoming traffic', 'Defender / Cloud / Inspect UDP traffic', 'Defender / Cloud / Inspect DNS (UDP)', 'Defender / Cloud / Inspect DNS (TCP)', 'Defender / Cloud / Inspect HTTP', 'Defender / Cloud / Inspect HTTPS', 'Defender / Cloud / Inspect SMTP', 'Defender / Cloud / Inspect SSH', 'Defender / Cloud / Inspect RDP', 'Defender / Cloud / Inspect FTP'] },
          { id: 'platforms', label: 'Also protect', kind: 'multiselect', showWhen: NETWORK_ON, options: o(['server', 'Windows Server'], ['older', 'Older Windows versions'], ['udpServer', 'UDP on Windows Server']), liveSource: ['Defender / Cloud / Network protection on Windows Server', 'Defender / Cloud / Network protection on older Windows versions', 'Defender / Cloud / UDP inspection on Windows Server'] },
          { id: 'optimizeUdp', label: 'Optimize UDP traffic', kind: 'multiselect', advanced: true, showWhen: NETWORK_ON, options: o(['incoming', 'Incoming'], ['outgoing', 'Outgoing']), liveSource: ['Defender / Cloud / Optimize incoming UDP', 'Defender / Cloud / Optimize outgoing UDP'] },
        ],
      },
      {
        id: 'updates',
        title: 'Updates & signatures',
        settings: [
          { id: 'signaturesBeforeScan', label: 'Update signatures before scanning', kind: 'toggle', options: o(['on', 'Yes'], ['off', 'No']), liveSource: ['Defender / Scheduled / Update signatures before scanning'] },
          { id: 'checkHours', label: 'Check for signature updates every', kind: 'number', unit: 'hours', max: 24, liveSource: ['Defender / Updates / Check for security intelligence updates every'] },
          { id: 'engineChannel', label: 'Engine updates', kind: 'select', options: DEFENDER_CHANNELS, liveSource: ['Defender / Updates / Engine update channel'] },
          { id: 'platformChannel', label: 'Platform updates', kind: 'select', options: DEFENDER_CHANNELS, liveSource: ['Defender / Updates / Platform update channel'] },
          { id: 'intelChannel', label: 'Security intelligence updates', kind: 'select', options: DEFENDER_CHANNELS, liveSource: ['Defender / Updates / Security intelligence update channel'] },
          { id: 'gradual', label: 'Gradual rollout', kind: 'toggle', options: o(['on', 'On'], ['off', 'Off']), liveSource: ['Defender / Updates / Disable gradual update rollout'] },
          { id: 'metered', label: 'Update over metered connections', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Defender / Updates / Allow updates over metered connections'] },
          { id: 'fallbackOrder', label: 'Fallback order', kind: 'text', advanced: true, help: 'For example InternalDefinitionUpdateServer|MicrosoftUpdateServer.', liveSource: ['Defender / Updates / Signature update fallback order'] },
          { id: 'offlineShares', label: 'Offline update file shares', kind: 'chips', advanced: true, liveSource: ['Defender / Updates / Offline update file shares'] },
          { id: 'vdiLocation', label: 'Shared signature location (VDI)', kind: 'text', advanced: true, liveSource: ['Defender / Updates / Shared security intelligence location (VDI)'] },
        ],
      },
    ],
  },
  {
    id: 'passwords',
    label: 'Passwords & Lock Screen',
    description: 'Device PIN, local account passwords, lockout and lock screen.',
    icon: KeyRound,
    sections: [
      {
        id: 'device',
        title: 'Device sign-in (PIN or password)',
        settings: [
          { id: 'devType', label: 'Allowed types', kind: 'select', options: o(['any', 'Password, numeric PIN or alphanumeric PIN'], ['alphanumeric', 'Password or alphanumeric PIN'], ['numeric', 'Numeric PIN only']), liveSource: ['Password / Device / Require alphanumeric password'] },
          { id: 'devMinLength', label: 'Minimum length', kind: 'number', unit: 'characters', min: 4, max: 16, liveSource: ['Password / Device / Minimum password length'] },
          { id: 'devComplexity', label: 'Complexity', kind: 'select', options: o(['digits', 'Digits only'], ['digitsLower', 'Digits and lowercase'], ['digitsLowerUpper', 'Digits, lowercase and uppercase'], ['all', 'Digits, lowercase, uppercase and symbols']), liveSource: ['Password / Device / Password complexity'] },
          { id: 'devSimple', label: 'Simple passwords (1111, 1234)', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Password / Device / Simple password'] },
          { id: 'devExpiry', label: 'Expires after', kind: 'number', unit: 'days', max: 730, liveSource: ['Password / Device / Password expiry'] },
          { id: 'devHistory', label: "Can't reuse the last", kind: 'number', unit: 'passwords', max: 50, liveSource: ['Password / Device / Password history'] },
          { id: 'autoLock', label: 'Lock after inactivity', kind: 'number', unit: 'minutes', max: 999, liveSource: ['Password / Device / Auto-lock after inactivity'] },
          { id: 'maxFailed', label: 'Maximum failed sign-in attempts', kind: 'number', max: 999, help: 'Too many failures locks the device and asks for the BitLocker recovery key.', liveSource: ['Password / Device / Maximum failed sign-in attempts'] },
        ],
      },
      {
        id: 'accounts',
        title: 'Local accounts',
        description: 'Applies to Windows 11 only.',
        settings: [
          { id: 'accMinLength', label: 'Minimum length', kind: 'number', unit: 'characters', max: 14, minOs: 11, liveSource: ['Password / Account / Minimum password length'] },
          { id: 'accComplexity', label: 'Require complex passwords', kind: 'toggle', options: o(['on', 'Yes'], ['off', 'No']), minOs: 11, liveSource: ['Password / Account / Password complexity'] },
          { id: 'accHistory', label: "Can't reuse the last", kind: 'number', unit: 'passwords', max: 24, minOs: 11, liveSource: ['Password / Account / Password history'] },
          { id: 'accMaxAge', label: 'Expires after', kind: 'number', unit: 'days', max: 999, minOs: 11, liveSource: ['Password / Account / Maximum password age'] },
          { id: 'accMinAge', label: 'Minimum age before a change', kind: 'number', unit: 'days', max: 998, minOs: 11, liveSource: ['Password / Account / Minimum password age'] },
          { id: 'accRelax', label: 'Allow lengths over 14 characters', kind: 'toggle', options: ALLOW_BLOCK, minOs: 11, liveSource: ['Password / Account / Relax minimum password length restriction'] },
          { id: 'accAudit', label: 'Audit passwords shorter than', kind: 'number', unit: 'characters', max: 128, minOs: 11, liveSource: ['Password / Account / Audit minimum password length compliance'] },
          { id: 'accReversible', label: 'Store passwords with reversible encryption', kind: 'toggle', options: ALLOW_BLOCK, minOs: 11, warning: 'Reversible encryption is close to storing passwords in plain text.', liveSource: ['Password / Account / Store passwords using reversible encryption'] },
          { id: 'lockThreshold', label: 'Lock the account after', kind: 'number', unit: 'failed attempts', max: 999, minOs: 11, liveSource: ['Password / Lockout / Lockout threshold'] },
          { id: 'lockDuration', label: 'Keep it locked for', kind: 'number', unit: 'minutes', max: 99999, minOs: 11, liveSource: ['Password / Lockout / Lockout duration'] },
          { id: 'lockReset', label: 'Reset the failure count after', kind: 'number', unit: 'minutes', max: 99999, minOs: 11, liveSource: ['Password / Lockout / Reset counter after'] },
          { id: 'adminLockout', label: 'Lock out the administrator account too', kind: 'toggle', options: ALLOW_BLOCK, minOs: 11, liveSource: ['Password / Lockout / Administrator account lockout'] },
        ],
      },
      {
        id: 'lockscreen',
        title: 'Lock screen',
        settings: [
          { id: 'lockProvider', label: 'Lock screen provider', kind: 'text', help: 'The app ID of the lock screen app.', liveSource: ['Password / Lock screen / Enforce lock screen provider'] },
          { id: 'slideshow', label: 'Lock screen slideshow', kind: 'toggle', options: ALLOW_BLOCK, liveSource: ['Password / Lock screen / Lock screen slideshow'] },
        ],
      },
    ],
  },
  {
    id: 'certificates',
    label: 'Certificates',
    description: 'Managed PFX certificates to install.',
    icon: FileBadge,
    sections: [
      {
        id: 'pfx',
        title: 'Managed certificates',
        settings: [
          { id: 'pfx', label: 'PFX certificates', kind: 'certList', liveSource: ['Certificates / Install managed PFX certificate'] },
        ],
      },
    ],
  },
]

export function categoryById(id: CategoryId): CategoryDef {
  const cat = CATEGORIES.find((c) => c.id === id)
  if (!cat) throw new Error(`Unknown category ${id}`)
  return cat
}

// ── Section icons ────────────────────────────────────────────────────────
// Shown in front of each section in a category's accordion.
const SECTION_ICONS: Record<string, LucideIcon> = {
  'osUpdates.install': Download,
  'osUpdates.version': Layers,
  'osUpdates.source': Server,
  'osUpdates.schedule': CalendarClock,
  'osUpdates.activeHours': Clock,
  'osUpdates.defer': PauseCircle,
  'osUpdates.restarts': RotateCcw,
  'bitlocker.general': Lock,
  'bitlocker.os': HardDrive,
  'bitlocker.osRecovery': LifeBuoy,
  'bitlocker.fixed': Database,
  'bitlocker.removable': Usb,
  'defender.realtime': Activity,
  'defender.scans': ScanSearch,
  'defender.threats': Bug,
  'defender.ransomware': FolderLock,
  'defender.exclusions': ListX,
  'defender.cloud': Cloud,
  'defender.updates': RefreshCw,
  'passwords.device': Smartphone,
  'passwords.accounts': UserRound,
  'passwords.lockscreen': MonitorSmartphone,
}

export function sectionIcon(category: CategoryDef, section: SectionDef): LucideIcon {
  return SECTION_ICONS[`${category.id}.${section.id}`] ?? category.icon
}
