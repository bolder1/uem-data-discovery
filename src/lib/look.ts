// The Look switch: puts data-look="idp" on <html> so index.css can re-point the tokens.
// On <html> (not a wrapper) so portalled dialogs, menus and toasts follow the look too.
import { useEffect } from 'react'
import { useLook, useNavDesign, type Look, type NavDesign } from './designVariant'

/** The Current nav mirrors today's live console, so it always keeps today's look. */
export function effectiveLook(look: Look, nav: NavDesign): Look {
  return nav === 'proposed' ? look : 'current'
}

/** Current is the absence of the attribute: :root alone defines it. */
export function applyLook(root: Pick<HTMLElement, 'setAttribute' | 'removeAttribute'>, look: Look): void {
  if (look === 'idp') root.setAttribute('data-look', 'idp')
  else root.removeAttribute('data-look')
}

/** Mount once at the app root. */
export function useApplyLook(): void {
  const [look] = useLook()
  const [nav] = useNavDesign()
  const shown = effectiveLook(look, nav)
  useEffect(() => { applyLook(document.documentElement, shown) }, [shown])
}
