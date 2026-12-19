import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// The look's named spacing (index.css --spacing-*), so h-ctl, size-ctl-sm, etc. merge as heights/sizes.
const twMerge = extendTailwindMerge({
  extend: { theme: { spacing: ['ctl-sm', 'ctl', 'ctl-lg', 'row', 'head'] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
