// Small display helpers shared by the Windows policy pages.
import { CATEGORIES, type WindowsPolicy } from '@/data/windowsPolicySchema'
import { deviceGroups } from '@/data/directory'

export const WP_BASE = '/mdm/windows/policies'

export const groupName = (id: string) => deviceGroups.find((g) => g.id === id)?.name ?? id

/** Unique devices across a set of groups. */
export function deviceCount(groupIds: string[]) {
  return new Set(deviceGroups.filter((g) => groupIds.includes(g.id)).flatMap((g) => g.members)).size
}

/** Labels of the categories a policy configures, in schema order. */
export function managesLabels(p: Pick<WindowsPolicy, 'categories'>) {
  return CATEGORIES.filter((c) => p.categories[c.id]).map((c) => c.label)
}
