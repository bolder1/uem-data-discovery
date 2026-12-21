// Prototype: which design to show while alternatives are being compared.
// Kept per browser so the choice follows you between pages. Remove once a design is picked.
import { useSyncExternalStore } from 'react'
import { ROLE, type Role } from './roles'

export const headerDesigns = ['classic', 'classic-v2', 'revamped', 'revamped-v2'] as const
export type HeaderDesign = (typeof headerDesigns)[number]

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

/** What a role may not change (owner, 21 Dec 2026): a Developer always sees Proposed, IDP and an empty tenant. */
export function pinsFor(role: Role | null): Partial<Record<string, string>> {
  return role === 'developer' ? { 'uem-nav-design': 'proposed', 'uem-look': 'idp', 'uem-tenant-data': 'empty' } : {}
}

const PINS = pinsFor(ROLE)

/** A stored choice: the pin when there is one, else the stored value if it is allowed, else the fallback. */
export function readStored<T extends string>(raw: string | null, allowed: readonly T[], fallback: T, pinned?: string): T {
  const v = (pinned ?? raw) as T | null
  return v && allowed.includes(v) ? v : fallback
}

function useStored<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (v: T) => void] {
  const pinned = PINS[key]
  const value = useSyncExternalStore(subscribe, () => {
    try {
      return readStored(localStorage.getItem(key), allowed, fallback, pinned)
    } catch {
      return readStored(null, allowed, fallback, pinned)
    }
  })
  const set = (v: T) => {
    if (pinned) return
    try { localStorage.setItem(key, v) } catch { /* private mode: the choice just won't stick */ }
    listeners.forEach((l) => l())
  }
  return [value, set]
}

/** UEM revamp: the proposed job-based navigation vs today's product-based one. Proposed is the default. */
export const navDesigns = ['proposed', 'current'] as const
export type NavDesign = (typeof navDesigns)[number]
export const useNavDesign = () => useStored<NavDesign>('uem-nav-design', navDesigns, 'proposed')

/** UEM revamp: today's look, or the IDP Policy Engine look (blue brand). Applies only with the Proposed nav. */
export const looks = ['current', 'idp'] as const
export type Look = (typeof looks)[number]
export const useLook = () => useStored<Look>('uem-look', looks, 'current')

/** Prototype only: show the sample tenant, or a brand-new one with nothing set up (to review empty states). */
export const tenantDatas = ['sample', 'empty'] as const
export type TenantData = (typeof tenantDatas)[number]
export const useTenantData = () => useStored<TenantData>('uem-tenant-data', tenantDatas, 'sample')
/** True when the prototype is showing a brand-new, empty tenant. */
export const useEmptyTenant = () => useTenantData()[0] === 'empty'

/** Prototype only: which first-time onboarding to show. A = guided until the first PC is approved; B = questions, then explore. */
export const onboardingVariants = ['a', 'b'] as const
export type OnboardingVariant = (typeof onboardingVariants)[number]
export const useOnboardingVariant = () => useStored<OnboardingVariant>('uem-onboarding-variant', onboardingVariants, 'a')

/** Prototype only: the picture beside the welcome questions. map = live fleet map; steps = one calm illustration per question. */
export const welcomeVisuals = ['showcase', 'ink', 'enterprise', 'flat', 'tiles', 'map'] as const
export type WelcomeVisual = (typeof welcomeVisuals)[number]
export const useWelcomeVisual = () => useStored<WelcomeVisual>('uem-welcome-visual', welcomeVisuals, 'showcase')

/** Header design on the app page. Revamped is the default. */
export const useHeaderDesign = () => useStored<HeaderDesign>('dd-design-header-v2', headerDesigns, 'revamped')

/** Prototype only (IDP look): the left sidebar's colour. Navy is the IDP default; the rest are candidates. */
export const sidebarTones = ['navy', 'slate', 'midnight', 'ink', 'white', 'mist'] as const
export type SidebarTone = (typeof sidebarTones)[number]
export const useSidebarTone = () => useStored<SidebarTone>('uem-sidebar', sidebarTones, 'navy')
