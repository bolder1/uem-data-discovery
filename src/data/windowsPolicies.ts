// Seed Windows Management Policies. Values are illustrative; group ids come
// from the shared directory (src/data/directory.ts).
import type { WindowsPolicy } from './windowsPolicySchema'

const at = '2026-12-02T10:14:00.000Z'

export const seedWindowsPolicies: WindowsPolicy[] = [
  {
    id: 'wp-kiosk',
    name: 'Kiosk',
    description: 'Lobby screens run the visitor sign-in site.',
    order: 1,
    enabled: true,
    categories: {
      kiosk: {
        logonNames: ['kioskuser'],
        appType: 'browser',
        url: 'https://visitors.example.com',
        blockedUrls: ['*.social.example'],
        navButtons: 'block',
      },
    },
    groupIds: ['dg-kiosks'],
    audit: { at, by: 'gautam' },
  },
  {
    id: 'wp-baseline',
    name: 'Baseline security',
    description: 'Encryption, antivirus and sign-in rules for every laptop.',
    order: 2,
    enabled: true,
    categories: {
      bitlocker: { enforce: 'on', osMethod: 'xts256', osStartup: 'tpm', osPassword: 'required', osBackup: 'allow', osBackupInfo: 'passwordsAndKeys' },
      defender: { realtime: 'allow', behavior: 'allow', cloudOn: 'on', cloudLevel: 'high', networkMode: 'audit', inspect: ['http', 'https', 'dnsUdp'] },
      passwords: { devMinLength: 8, devComplexity: 'digitsLowerUpper', autoLock: 10, maxFailed: 10 },
    },
    groupIds: ['dg-remote', 'dg-leaders'],
    audit: { at, by: 'gautam' },
  },
  {
    id: 'wp-pilot',
    name: 'Update rings – Pilot',
    description: 'Early feature updates for the pilot group.',
    order: 3,
    enabled: true,
    categories: {
      osUpdates: { autoUpdate: 'scheduled', branch: 'releasePreview', installTime: '03:00', installDay: 'everyday', deferQuality: 0, deadlineQuality: 2, graceQuality: 1 },
    },
    groupIds: [],
    audit: { at, by: 'gautam' },
  },
]
