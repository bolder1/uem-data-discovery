// Everything the Home widgets read, gathered once per render of the board from the live stores.
import { useMemo } from 'react'
import { fleetMetrics, type FleetMetrics } from '@/data/fleetMetrics'
import { fleetCommands, relTime } from '@/data/deviceActivity'
import { classifications } from '@/data/classifications'
import { inventory } from '@/data/deviceInventory'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { useProfiles } from '@/store/ProfilesContext'
import { useAppLibrary } from '@/store/AppLibraryContext'
import { useDataDiscovery } from '@/store/DataDiscoveryContext'
import type { Range } from './model'

export interface PortalSummary {
  pendingApprovals: number
  mostRequested: { label: string; count: number }[]
  enabled: boolean
}

export interface WidgetData {
  range: Range
  fleet: FleetMetrics
  policies: { id: string; name: string; kind: 'Windows policy' | 'Apple profile'; updatedAt: string; assigned: boolean; to: string }[]
  coverage: number
  profilesByPlatform: { label: string; count: number }[]
  appFailures: { label: string; count: number }[]
  findingsByClass: { label: string; count: number }[]
  exposed: number
  scans: { id: string; label: string; status: string; found: number; when: string }[]
  activity: { id: string; who: string; what: string; target: string; when: string }[]
  setup: { label: string; done: boolean; to: string }[]
  portal: PortalSummary | null
}

export function useWidgetData(range: Range, staleDays: number, portal: PortalSummary | null): WidgetData {
  const { policies } = useWindowsPolicies()
  const { configProfiles } = useProfiles()
  const { apps } = useAppLibrary()
  const { findings, scans, configurations } = useDataDiscovery()

  return useMemo(() => {
    const fleet = fleetMetrics(range, staleDays)
    const allPolicies: WidgetData['policies'] = [
      ...policies.map((p) => ({
        id: p.id,
        name: p.name,
        kind: 'Windows policy' as const,
        updatedAt: p.audit.at,
        assigned: p.groupIds.length > 0,
        to: `/p/mdm/windows/policies/${p.id}`,
      })),
      ...configProfiles.map((p) => ({
        id: p.id,
        name: p.name,
        kind: 'Apple profile' as const,
        updatedAt: p.updatedAt,
        assigned: p.allDevices || p.includedTargets.length > 0,
        to: `/p/mdm/apple/profiles/${p.id}`,
      })),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    const everyone = configProfiles.some((p) => p.allDevices)
    const targeted = new Set(configProfiles.flatMap((p) => p.includedTargets))
    const covered = everyone ? inventory.length : inventory.filter((d) => d.groups.some((g) => targeted.has(g))).length

    const classCount = new Map<string, number>()
    for (const f of findings) for (const c of f.classificationIds) classCount.set(c, (classCount.get(c) ?? 0) + 1)

    return {
      range,
      fleet,
      policies: allPolicies,
      coverage: inventory.length ? Math.round((covered / inventory.length) * 100) : 0,
      profilesByPlatform: [
        { label: 'iOS and iPadOS', count: configProfiles.filter((p) => p.os === 'ios').length },
        { label: 'macOS', count: configProfiles.filter((p) => p.os === 'macos').length },
        { label: 'Windows', count: policies.length },
      ],
      appFailures: apps
        .filter((a) => a.stats.failed > 0)
        .map((a) => ({ label: a.name, count: a.stats.failed }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      findingsByClass: classifications
        .map((c) => ({ label: `${c.abbr} · ${c.label}`, count: classCount.get(c.id) ?? 0 }))
        .filter((c) => c.count > 0)
        .sort((a, b) => b.count - a.count),
      exposed: findings.filter((f) => f.publicAccess && f.status !== 'dismissed').length,
      scans: [...scans]
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .slice(0, 5)
        .map((s) => ({ id: s.id, label: configurations.find((c) => c.id === s.configurationId)?.name ?? 'Scan', status: s.status, found: s.sensitiveFound, when: s.startedAt })),
      activity: fleetCommands()
        .slice(0, 8)
        .map(({ event, device }) => ({ id: event.id, who: event.by, what: event.title, target: device.name, when: relTime(event.at) })),
      setup: [
        { label: 'Enroll devices', done: inventory.length > 0, to: '/p/devices' },
        { label: 'Create a Windows policy', done: policies.length > 0, to: '/p/mdm/windows/policies' },
        { label: 'Assign an Apple profile', done: configProfiles.some((p) => p.allDevices || p.includedTargets.length > 0), to: '/p/mdm/apple/profiles' },
        { label: 'Connect a data source', done: configurations.length > 0, to: '/p/data-discovery/sources' },
        { label: 'Set up the self-service portal', done: !!portal?.enabled, to: '/p/portal' },
      ],
      portal,
    }
  }, [range, staleDays, portal, policies, configProfiles, apps, findings, scans, configurations])
}
