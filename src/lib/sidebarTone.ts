// Sidebar colour: data-sidebar on <html>; index.css re-points the --sidebar-* tokens under the IDP look.
import { useEffect } from 'react'
import { useSidebarTone, type SidebarTone } from './designVariant'

export { sidebarTones, type SidebarTone } from './designVariant'

/** Slate (the IDP default) is the absence of the attribute. */
export function applySidebarTone(root: Pick<HTMLElement, 'setAttribute' | 'removeAttribute'>, tone: SidebarTone): void {
  if (tone === 'slate') root.removeAttribute('data-sidebar')
  else root.setAttribute('data-sidebar', tone)
}

/** Mount once at the app root, beside useApplyLook. */
export function useApplySidebarTone(): void {
  const [tone] = useSidebarTone()
  useEffect(() => { applySidebarTone(document.documentElement, tone) }, [tone])
}
