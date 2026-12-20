// UEM revamp → People. Users, user groups and the directories they sync from.
// Users are the org directory's people (`directory.ts`), so device counts and
// incident counts line up with Devices and Incidents. Deterministic.
import { INVENTORY_NOW, inventory } from './deviceInventory'
import { departments, userGroups as dirGroups, users as dirUsers } from './directory'
import { seedIncidents } from './incidents'

export const userSources = ['Azure AD', 'Google', 'Local'] as const
export type UserSource = (typeof userSources)[number]

export const SOURCE_DOT: Record<UserSource, string> = {
  'Azure AD': 'bg-brand-500',
  // IDP: brand for a directory, grey for local accounts (no per-source hues).
  Google: 'bg-success-500 idp:bg-brand-500',
  Local: 'bg-gray-400',
}

export interface Person {
  id: string
  name: string
  email: string
  title: string
  department: string
  source: UserSource
  deviceIds: string[]
  groups: string[]
}

export interface PeopleGroup {
  id: string
  name: string
  description: string
  /** Synced groups come from the directory and can't be edited here. */
  source: 'Directory' | 'Local'
  members: string[]
}

const deptName = (id: string) => departments.find((d) => d.id === id)?.name ?? '—'
const contractorIds = new Set(dirGroups.find((g) => g.id === 'ug-contractors')?.members ?? [])
const leaderIds = new Set(dirGroups.find((g) => g.id === 'ug-leaders')?.members ?? [])

// Most people sync from Entra ID; a few were added by hand. (Google Workspace isn't connected.)
const sourceOf = (i: number): UserSource => (i % 23 === 5 ? 'Local' : 'Azure AD')

const inDept = (dept: string) => dirUsers.filter((u) => deptName(u.department) === dept).map((u) => u.id)

export const peopleGroups: PeopleGroup[] = [
  { id: 'g-all', name: 'All users', description: 'Everyone in the tenant', source: 'Local', members: dirUsers.map((u) => u.id) },
  { id: 'g-finance', name: 'Finance', description: 'Synced from the Finance department', source: 'Directory', members: inDept('Finance') },
  { id: 'g-engineering', name: 'Engineering', description: 'Synced from the Engineering department', source: 'Directory', members: inDept('Engineering') },
  { id: 'g-sales', name: 'Sales', description: 'Synced from the Sales department', source: 'Directory', members: inDept('Sales') },
  { id: 'g-contractors', name: 'Contractors', description: 'External staff with time-limited access', source: 'Directory', members: [...contractorIds] },
  { id: 'g-leadership', name: 'Leadership', description: 'Department heads', source: 'Local', members: [...leaderIds] },
]

export const people: Person[] = dirUsers.map((u, i) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  title: u.title,
  department: deptName(u.department),
  source: sourceOf(i),
  deviceIds: inventory.filter((d) => d.owner?.id === u.id).map((d) => d.id),
  groups: peopleGroups.filter((g) => g.members.includes(u.id)).map((g) => g.name),
}))

export const personDepartments = departments.map((d) => d.name)

/** Incidents that name this person, newest first. */
export const incidentsFor = (name: string) =>
  seedIncidents.filter((i) => i.user === name).sort((a, b) => b.at.localeCompare(a.at))

export const openIncidentCount = (name: string) => incidentsFor(name).filter((i) => i.status !== 'Resolved').length

/* Directory sources */

export type SyncStatus = 'Healthy' | 'Warnings' | 'Failed'
// IDP: red only for a failure; Healthy is brand and Warnings grey (the word carries it).
export const SYNC_DOT: Record<SyncStatus, string> = { Healthy: 'bg-success-500 idp:bg-brand', Warnings: 'bg-warning-500 idp:bg-gray-500', Failed: 'bg-danger-500' }

export interface DirectorySource {
  id: string
  name: string
  summary: string
  connected: boolean
  lastSync?: string
  lastSyncBy?: string
  users?: number
  groups?: number
  status?: SyncStatus
  statusNote?: string
}

const hoursAgo = (h: number) => new Date(INVENTORY_NOW.getTime() - h * 3_600_000).toISOString()

export const directorySources: DirectorySource[] = [
  {
    id: 'entra', name: 'Microsoft Entra ID', summary: 'Users, groups and departments from Azure AD',
    connected: true, lastSync: hoursAgo(0.6), lastSyncBy: 'Scheduled sync',
    users: people.filter((p) => p.source === 'Azure AD').length,
    groups: peopleGroups.filter((g) => g.source === 'Directory').length,
    status: 'Healthy', statusNote: 'Syncs every hour',
  },
  { id: 'google', name: 'Google Workspace', summary: 'Users and organizational units', connected: false },
  { id: 'okta', name: 'Okta', summary: 'Users and groups through SCIM', connected: false },
  { id: 'ldap', name: 'LDAP / Active Directory', summary: 'On-premises directory through the miniOrange gateway', connected: false },
]
