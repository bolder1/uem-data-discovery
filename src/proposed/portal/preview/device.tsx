import { createContext, useContext } from 'react'

/** Which device shell the portal views are rendered inside. Views adapt columns, spacing and controls. */
export type DeviceKind = 'mac' | 'ipad' | 'phone'

export const DeviceContext = createContext<DeviceKind>('mac')
export const useDevice = () => useContext(DeviceContext)

/** Spring used for most portal motion: quick, no visible bounce. */
export const SPRING = { type: 'spring', stiffness: 420, damping: 34 } as const

/**
 * Thumb-reach footer (phone only). The phone shell provides a slot pinned to the bottom of the
 * screen, above the tab bar when there is one. A page's one main action renders into it with
 * <ThumbAction>, so it sits where a thumb rests instead of wherever the content happens to end.
 * Off the phone there is no slot, so pages keep their own inline button.
 */
export const ThumbSlotContext = createContext<HTMLElement | null>(null)
export const useThumbSlot = () => useContext(ThumbSlotContext)

/** Phone only: a page can take over the nav bar's back button while it shows a sub-screen. */
export type PhoneBack = { label: string; go: () => void } | null
export const PhoneBackContext = createContext<((b: PhoneBack) => void) | null>(null)
