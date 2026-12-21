// What the Developer role sees of the console chrome (owner, 21 Dec 2026: onboarding only).
import { isDevPath, type Role } from '@/lib/roles'
import type { NavGroup } from './proposedNavData'

/** Only links a developer may open; a group left with nothing to open is dropped. */
export function devNav(groups: NavGroup[]): NavGroup[] {
  return groups.flatMap((g) => {
    const children = g.children?.filter((c) => c.to && isDevPath(c.to))
    if (g.children) return children && children.length ? [{ ...g, children }] : []
    return g.to && isDevPath(g.to) ? [g] : []
  })
}

export type PanelSection = 'product' | 'onboarding'

/** Which parts of the prototype settings panel show: none before sign-in, onboarding only for a developer. */
export function panelSections(role: Role | null): PanelSection[] {
  if (!role) return []
  return role === 'developer' ? ['onboarding'] : ['product', 'onboarding']
}
