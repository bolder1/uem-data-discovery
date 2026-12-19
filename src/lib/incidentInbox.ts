// The incident inbox's list logic, shared by both looks.
import { incidentStatuses, type Incident, type IncidentStatus } from '@/data/incidents'

/** URL words for the two status filters that aren't a single status. */
export const STATUS_OPEN = 'open'
export const STATUS_ANY = 'any'
export type StatusFilter = typeof STATUS_OPEN | typeof STATUS_ANY | IncidentStatus

/** The IDP inbox's status tabs. Same values as the Current dropdown, so ?status= links keep working. */
export const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: STATUS_OPEN, label: 'Open' },
  ...incidentStatuses.map((s) => ({ value: s, label: s })),
  { value: STATUS_ANY, label: 'All' },
]

/** The incident side panel's width: 512px under Current, the IDP sheet width (560px) under IDP. */
export const INCIDENT_PANEL_CLASS = 'w-full gap-0 sm:max-w-lg idp:sm:max-w-(--sheet-w)'

/** A copy of the list with the given incidents moved to a new status. Others keep their identity. */
export function setIncidentStatus(list: Incident[], ids: string[], status: IncidentStatus): Incident[] {
  if (!ids.length) return list
  const pick = new Set(ids)
  return list.map((i) => (pick.has(i.id) ? { ...i, status } : i))
}
