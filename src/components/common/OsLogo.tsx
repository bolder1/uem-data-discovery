// The operating systems' own logos (official marks via Devicon, MIT), so a
// platform reads at a glance instead of from its label. Logos keep their own
// colour: that colour is what makes them scannable, and it stays inside the
// mark (cards and text remain brand + gray).
import { cn } from '@/lib/utils'
import windows from '@/assets/os/windows.svg'
import apple from '@/assets/os/apple.svg'
import android from '@/assets/os/android.svg'
import linux from '@/assets/os/linux.svg'
import type { Platform } from '@/lib/gettingStarted'

// iPhone & iPad and macOS share Apple's mark; the label beside it tells them apart.
const SRC: Record<Platform, string> = { windows, macos: apple, ios: apple, android, linux }

/** The platform's own logo. `muted` drains the colour for not-chosen or unavailable states. */
export function OsLogo({ platform, className, muted }: { platform: Platform; className?: string; muted?: boolean }) {
  return (
    <img src={SRC[platform]} alt="" aria-hidden draggable={false}
      className={cn('size-5 shrink-0 select-none object-contain transition-[filter,opacity]', muted && 'opacity-50 grayscale', className)} />
  )
}
