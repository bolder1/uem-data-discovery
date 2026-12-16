// UEM revamp → Cloud apps (the CASB side). SaaS apps seen in device traffic,
// how risky each is, and the admin's decision on it. Home's numbers and a
// device's "Cloud apps used" read from here, so they always agree.
import { useSyncExternalStore } from 'react'

export type AppRisk = 'Critical' | 'High' | 'Medium' | 'Low'
export type AppDecision = 'Sanctioned' | 'Not reviewed' | 'Blocked'

export interface CloudApp {
  id: string
  name: string
  category: string
  risk: AppRisk
  /** Why the risk is what it is — shown on hover / in detail. */
  riskWhy: string
  users: number
  devices: number
  /** Uploaded in the last 30 days, in MB. */
  uploadedMb: number
  decision: AppDecision
  /** Connected over API (data at rest is scanned, not just traffic seen). */
  connected?: boolean
  firstSeen: string
}

export const cloudApps: CloudApp[] = [
  { id: 'm365', name: 'Microsoft 365', category: 'Productivity', risk: 'Low', riskWhy: 'SOC 2, ISO 27001, admin controls, data stays in region', users: 198, devices: 402, uploadedMb: 48200, decision: 'Sanctioned', connected: true, firstSeen: '2025-03-02' },
  { id: 'slack', name: 'Slack', category: 'Collaboration', risk: 'Low', riskWhy: 'SOC 2, enterprise key management', users: 176, devices: 350, uploadedMb: 9100, decision: 'Sanctioned', firstSeen: '2025-03-02' },
  { id: 'gws', name: 'Google Workspace', category: 'Productivity', risk: 'Low', riskWhy: 'SOC 2, ISO 27001', users: 41, devices: 60, uploadedMb: 3200, decision: 'Sanctioned', firstSeen: '2025-06-11' },
  { id: 'zoom', name: 'Zoom', category: 'Meetings', risk: 'Low', riskWhy: 'SOC 2, end-to-end encryption option', users: 150, devices: 300, uploadedMb: 640, decision: 'Sanctioned', firstSeen: '2025-03-02' },
  { id: 'jira', name: 'Jira', category: 'Engineering', risk: 'Low', riskWhy: 'SOC 2, SSO enforced', users: 88, devices: 140, uploadedMb: 410, decision: 'Sanctioned', firstSeen: '2025-04-20' },
  { id: 'gdrive-personal', name: 'Google Drive (personal)', category: 'File sharing', risk: 'High', riskWhy: 'Personal account: company has no control or audit', users: 23, devices: 27, uploadedMb: 2900, decision: 'Blocked', firstSeen: '2026-02-14' },
  { id: 'dropbox', name: 'Dropbox (personal)', category: 'File sharing', risk: 'High', riskWhy: 'Personal account: no audit, public links allowed', users: 9, devices: 11, uploadedMb: 760, decision: 'Blocked', firstSeen: '2026-01-08' },
  { id: 'chatgpt', name: 'ChatGPT', category: 'Generative AI', risk: 'High', riskWhy: 'Free tier may train on pasted content', users: 64, devices: 81, uploadedMb: 120, decision: 'Not reviewed', firstSeen: '2026-11-02' },
  { id: 'wetransfer', name: 'WeTransfer', category: 'File sharing', risk: 'Critical', riskWhy: 'Anonymous links, no account needed to download', users: 12, devices: 14, uploadedMb: 5400, decision: 'Not reviewed', firstSeen: '2026-11-09' },
  { id: 'notion', name: 'Notion', category: 'Productivity', risk: 'Medium', riskWhy: 'SOC 2, but public page sharing is on by default', users: 31, devices: 40, uploadedMb: 230, decision: 'Not reviewed', firstSeen: '2026-11-05' },
  { id: 'canva', name: 'Canva', category: 'Design', risk: 'Medium', riskWhy: 'Shared design links are public by default', users: 22, devices: 25, uploadedMb: 880, decision: 'Not reviewed', firstSeen: '2026-11-11' },
  { id: 'claude', name: 'Claude', category: 'Generative AI', risk: 'Medium', riskWhy: 'Business plan available; consumer plan in use', users: 18, devices: 22, uploadedMb: 45, decision: 'Not reviewed', firstSeen: '2026-11-12' },
  { id: 'telegram', name: 'Telegram Web', category: 'Messaging', risk: 'High', riskWhy: 'Unmanaged messaging, file sharing to anyone', users: 5, devices: 6, uploadedMb: 150, decision: 'Not reviewed', firstSeen: '2026-11-13' },
  { id: 'smallpdf', name: 'Smallpdf', category: 'Document tools', risk: 'High', riskWhy: 'Files uploaded to a third party to convert', users: 14, devices: 15, uploadedMb: 310, decision: 'Not reviewed', firstSeen: '2026-11-14' },
  { id: 'github', name: 'GitHub', category: 'Engineering', risk: 'Low', riskWhy: 'SOC 2, SSO enforced on the company org', users: 72, devices: 90, uploadedMb: 1900, decision: 'Sanctioned', firstSeen: '2025-04-20' },
  { id: 'figma', name: 'Figma', category: 'Design', risk: 'Low', riskWhy: 'SOC 2, SSO', users: 19, devices: 24, uploadedMb: 700, decision: 'Sanctioned', firstSeen: '2025-05-01' },
]

/** API connectors an admin can add, for data-at-rest scanning and control. */
export const connectors = [
  { name: 'Microsoft 365', connected: true, detail: 'OneDrive, SharePoint, Exchange and Teams' },
  { name: 'Google Workspace', connected: false, detail: 'Drive, Gmail and shared drives' },
  { name: 'Slack', connected: false, detail: 'Files and messages in public channels' },
  { name: 'Box', connected: false, detail: 'Files and shared links' },
]

export const cloudAppById = (id: string) => cloudApps.find((a) => a.id === id)

/* Decisions made in this session (prototype memory only; gone on reload). */

let decisions: Record<string, { decision: AppDecision; at: string; by: string }> = {}
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

export function decideApp(id: string, decision: AppDecision, by = 'gautam') {
  decisions = { ...decisions, [id]: { decision, at: new Date().toISOString(), by } }
  listeners.forEach((l) => l())
}

/** Every app with the latest decision applied, plus who made it (when it changed here). */
export function useCloudApps() {
  const made = useSyncExternalStore(subscribe, () => decisions)
  return cloudApps.map((a) => (made[a.id] ? { ...a, decision: made[a.id].decision, decided: made[a.id] } : { ...a, decided: undefined }))
}
