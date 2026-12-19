// Every widget the Home dashboard can hold: the one list of widget ids (Task 5 renders them).

export type WidgetCategory = 'Fleet' | 'Compliance' | 'Policies' | 'Apps' | 'Data protection' | 'Admin'

export const WIDGET_TYPES = [
  // Fleet
  'devices-by-os',
  'enrollment-status',
  'check-in-freshness',
  'device-ownership',
  'enrollment-trend',
  // Compliance
  'compliance-rate',
  'non-compliant-devices',
  'encryption-status',
  'os-currency',
  'pending-updates',
  // Policies
  'policy-coverage',
  'policies-failing',
  'recent-policy-changes',
  'profiles-by-platform',
  // Apps
  'app-install-failures',
  'most-requested-apps',
  'pending-approvals',
  // Data protection
  'findings-by-risk',
  'exposed-items',
  'scan-activity',
  // Admin
  'admin-activity',
  'getting-started',
] as const

export type WidgetType = (typeof WIDGET_TYPES)[number]

export interface WidgetDef {
  type: WidgetType
  title: string
  description: string
  category: WidgetCategory
  /** Width in twelfths of a row. */
  minSpan: number
  maxSpan: number
  defaultSpan: number
}

const w = (type: WidgetType, title: string, category: WidgetCategory, description: string, minSpan = 3, maxSpan = 12, defaultSpan = 4): WidgetDef => ({
  type,
  title,
  category,
  description,
  minSpan,
  maxSpan,
  defaultSpan,
})

export const CATALOG: WidgetDef[] = [
  w('devices-by-os', 'Devices by OS', 'Fleet', 'How the fleet splits across iOS, iPadOS, macOS and Windows.'),
  w('enrollment-status', 'Enrollment', 'Fleet', 'Devices by how they enrolled.'),
  w('check-in-freshness', 'Last check-in', 'Fleet', 'How recently devices checked in, and how many are stale.'),
  w('device-ownership', 'Ownership', 'Fleet', 'Company-owned and BYOD devices.', 3, 6, 3),
  w('enrollment-trend', 'New enrollments', 'Fleet', 'Devices enrolled per day over the range.', 4, 12, 6),
  w('compliance-rate', 'Compliance', 'Compliance', 'Share of devices that are compliant.', 3, 6, 3),
  w('non-compliant-devices', 'Non-compliant devices', 'Compliance', 'The devices that need attention first.', 4, 12, 6),
  w('encryption-status', 'Encryption', 'Compliance', 'FileVault and BitLocker coverage.'),
  w('os-currency', 'OS version', 'Compliance', 'Devices on the current OS and those behind.'),
  w('pending-updates', 'Pending OS updates', 'Compliance', 'Devices waiting on an OS update.', 3, 6, 3),
  w('policy-coverage', 'Policy coverage', 'Policies', 'Devices with at least one policy or profile assigned.', 3, 6, 3),
  w('policies-failing', 'Unassigned policies', 'Policies', 'Policies and profiles not assigned to any device or group.'),
  w('recent-policy-changes', 'Recently changed policies', 'Policies', 'The latest policy and profile edits.', 4, 12, 6),
  w('profiles-by-platform', 'Profiles by platform', 'Policies', 'Configuration profiles per platform.'),
  w('app-install-failures', 'App install failures', 'Apps', 'Apps that failed to install on devices.'),
  w('most-requested-apps', 'Most requested apps', 'Apps', 'What people ask for in the self-service portal.'),
  w('pending-approvals', 'Pending app approvals', 'Apps', 'Portal requests waiting for an admin.', 3, 6, 3),
  w('findings-by-risk', 'Sensitive findings', 'Data protection', 'Data Discovery findings by classification.'),
  w('exposed-items', 'Exposed items', 'Data protection', 'Sensitive items shared publicly or externally.', 3, 6, 3),
  w('scan-activity', 'Scan activity', 'Data protection', 'Recent Data Discovery scans.'),
  w('admin-activity', 'Admin activity', 'Admin', 'Who changed what, most recent first.', 4, 12, 6),
  w('getting-started', 'Getting started', 'Admin', 'Setup steps left for this tenant.'),
]

export const widgetDef = (type: WidgetType): WidgetDef => CATALOG.find((d) => d.type === type)!

export const isWidgetType = (v: unknown): v is WidgetType => (WIDGET_TYPES as readonly string[]).includes(v as string)
