// A page's action bar (Save / Discard), laid out as its own row under the scrolling
// content — the bottom twin of the top bar, not something floating over the page.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { footerClasses } from './shell-classes'

const SLOT_ID = 'page-footer-slot'

/** Where page footers land; AppShell renders it right after <main>. */
export function PageFooterSlot() {
  return <div id={SLOT_ID} className="shrink-0 empty:hidden" />
}

/** Render a footer bar into the shell's slot, full width, aligned with the page content.
 *  `wide` matches a page that takes the whole window (`handle: { wide: true }`); `compact` is a slimmer bar for navigation. */
export function PageFooter({ children, wide, compact }: { children: React.ReactNode; wide?: boolean; compact?: boolean }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setSlot(document.getElementById(SLOT_ID)), [])
  if (!slot) return null
  const cls = footerClasses({ wide, compact })
  return createPortal(
    <div className={cls.outer}>
      <div className={cls.inner}>{children}</div>
    </div>,
    slot,
  )
}
