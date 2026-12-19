import { useContext, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { PhoneBackContext, useThumbSlot, type PhoneBack } from './device'

/** Renders its children into the phone's thumb-reach footer. Renders nothing when there is no slot. */
export function ThumbAction({ children }: { children: React.ReactNode }) {
  const slot = useThumbSlot()
  return slot ? createPortal(<div className="pointer-events-auto">{children}</div>, slot) : null
}

/**
 * Points the phone nav bar's back button at a page's own sub-screen (e.g. form → list) and returns
 * true when it did, so the page can drop its inline back link. Off the phone it does nothing.
 */
export function usePhoneBack(back: PhoneBack): boolean {
  const set = useContext(PhoneBackContext)
  const go = useRef(back?.go)
  go.current = back?.go
  const label = back?.label ?? null
  useEffect(() => {
    if (!set) return
    set(label ? { label, go: () => go.current?.() } : null)
    return () => set(null)
  }, [set, label])
  return !!set
}
