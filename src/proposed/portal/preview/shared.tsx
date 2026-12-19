import { useManaging } from './store-views'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, Bookmark, CheckCheck, ChevronRight, Cast, Ellipsis, EyeOff, Folder, House, LayoutGrid, MessageSquarePlus, MessagesSquare, MonitorSmartphone, RefreshCw, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import { configFor, type Branding, type PortalConfig, type ViewConfig } from '@/proposed/portal/lib/types'
import { BookmarksView, HomeView, RequestsHub } from './portal-views'
import { StoreView } from './store-views'
import { CastChip, CastView, ChatView, DeviceView, FilesView, KIND, MoreView, NotificationsView, openNoticeNext } from './more-views'
import { inbox, noticesFor, unreadChats, unreadNotices, useInbox } from './inbox'
import { timeAgo } from '@/proposed/portal/lib/format'
import { useDevice } from './device'

export type PortalView = 'home' | 'catalog' | 'requests' | 'bookmarks' | 'notifications' | 'chat' | 'files' | 'cast' | 'device' | 'more'
export type { PortalLayout } from '@/proposed/portal/lib/types'

/** What the user sees when a field is blank: the default branding. */
export const DEFAULT_BRANDING: Branding = {
  logo: null,
  heading: 'Self Service',
  subheading: 'Apps and resources from your school.',
  portalName: 'Self Service',
  accent: '#2563EB',
}

export function resolveBranding(b: Branding): Branding {
  return {
    logo: b.logo,
    heading: b.heading.trim() || DEFAULT_BRANDING.heading,
    subheading: b.subheading.trim() || DEFAULT_BRANDING.subheading,
    portalName: b.portalName.trim() || DEFAULT_BRANDING.portalName,
    accent: b.accent || DEFAULT_BRANDING.accent,
  }
}

export function BrandMark({ branding, size = 28 }: { branding: Branding; size?: number }) {
  if (branding.logo) return <img src={branding.logo} alt="" className="shrink-0 rounded-lg object-contain" style={{ width: size, height: size }} />
  return (
    <span className="flex shrink-0 items-center justify-center rounded-lg text-white" style={{ width: size, height: size, background: branding.accent }}>
      <svg viewBox="0 0 24 24" className="size-[60%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    </span>
  )
}

export const NAV_META: Record<PortalView, { label: string; short: string; icon: LucideIcon; sub: string }> = {
  home: { label: 'Home', short: 'Home', icon: House, sub: 'Overview' },
  catalog: { label: 'App Catalog', short: 'Apps', icon: LayoutGrid, sub: 'Install approved apps' },
  requests: { label: 'Requests', short: 'Requests', icon: MessageSquarePlus, sub: 'Ask for an app and track it' },
  notifications: { label: 'Notifications', short: 'Alerts', icon: Bell, sub: 'Messages from school and IT' },
  chat: { label: 'Chat', short: 'Chat', icon: MessagesSquare, sub: 'Help desk and school teams' },
  files: { label: 'Files', short: 'Files', icon: Folder, sub: 'Documents shared by school' },
  bookmarks: { label: 'Bookmarks', short: 'Bookmarks', icon: Bookmark, sub: 'Sites and resources' },
  cast: { label: 'Screen share', short: 'Share', icon: Cast, sub: 'Let IT see your screen to help' },
  device: { label: 'Account & device', short: 'Account', icon: MonitorSmartphone, sub: 'Enrolment, info and sign-in' },
  more: { label: 'More', short: 'More', icon: Ellipsis, sub: '' },
}

/**
 * Sidebar groups, by what people come to do: get apps, find school stuff, get help.
 * Notifications and Account live in the top bar (bell and avatar), as in most apps, so they
 * are reachable from every page without taking a row in the nav.
 */
export const NAV_GROUPS: { title?: string; items: PortalView[] }[] = [
  { items: ['home'] },
  { title: 'Apps', items: ['catalog', 'requests'] },
  { title: 'Resources', items: ['files', 'bookmarks'] },
  { title: 'Get help', items: ['chat', 'cast'] },
]
/** Views reached from the top bar rather than the nav. */
export const TOP_BAR_VIEWS: PortalView[] = ['notifications', 'device']
const SECTION_VIEWS = ['catalog', 'requests', 'notifications', 'chat', 'files', 'bookmarks', 'cast'] as const

/** State every device shell shares: visible sections, the open one, search, and sync status. */
export function usePortal(config: PortalConfig, deviceId: string, mode: 'live' | 'preview', initialView?: PortalView) {
  const { devices, latest, syncDevice, requests } = useStore()
  const device = devices.find((d) => d.id === deviceId)!
  // Everything below sees only what the admin set for this user's role.
  const view_ = configFor(config, device.audience)
  const branding = resolveBranding(config.branding)
  // Home is the overview of whatever sections are on, so it only exists when at least one is.
  const sections = SECTION_VIEWS.filter((k) => view_.sections[k])
  // This device is always there: it's where enrolment, sign-in and sync live.
  const nav: PortalView[] = sections.length ? ['home', ...sections, 'device'] : ['device']
  const ib = useInbox()
  const [view, setView] = useState<PortalView | null>(initialView ?? nav[0] ?? null)
  const [query, setQuery] = useState('')
  const [prefillApp, setPrefillApp] = useState('')

  // A section the admin just hid can't stay open: fall back to the first visible one.
  const navKey = nav.join()
  useEffect(() => {
    if (!view || (view !== 'more' && !nav.includes(view))) setView(nav[0] ?? null)
  }, [navKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (initialView && nav.includes(initialView)) setView(initialView)
  }, [initialView]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    config: view_,
    device,
    branding,
    nav,
    view,
    setView,
    query,
    setQuery,
    prefillApp,
    setPrefillApp,
    updateAvailable: mode === 'live' && device.syncedVersion < latest.version,
    latestVersion: latest.version,
    sync: () => syncDevice(deviceId),
    myPending: requests.filter((r) => r.deviceId === deviceId && r.status === 'pending').length,
    badges: {
      requests: requests.filter((r) => r.deviceId === deviceId && r.status === 'pending').length,
      notifications: view_.sections.notifications ? unreadNotices(ib, device.audience) : 0,
      chat: view_.sections.chat ? unreadChats(ib, device.audience) : 0,
    } as Record<string, number>,
    preview: mode === 'preview',
  }
}
export type PortalState = ReturnType<typeof usePortal>

export function UpdateBanner({ p, className }: { p: PortalState; className?: string }) {
  if (!p.updateAvailable) return null
  return (
    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className={cn('overflow-hidden border-b border-blue-100 bg-blue-50 text-[12px] text-blue-900', className)}>
      <div className="flex items-center gap-2 px-4 py-2">
        <RefreshCw className="size-3.5 shrink-0" />
        <span className="flex-1">Your school updated this portal (version {p.latestVersion}). It applies at the next device sync.</span>
        <motion.button whileTap={{ scale: 0.95 }} onClick={p.sync} className="shrink-0 rounded-md bg-blue-600 px-2.5 py-1 font-medium text-white hover:bg-blue-700">Sync now</motion.button>
      </div>
    </motion.div>
  )
}

export function EmptyPortal() {
  return (
    <div className="flex h-full min-h-[320px] flex-col items-center justify-center px-10 text-center text-slate-500">
      <EyeOff className="mb-3 size-8 text-slate-300" />
      <p className="text-[15px] font-semibold text-slate-800">Nothing to show yet</p>
      <p className="mt-1 max-w-xs">Nothing has been turned on for this device yet.</p>
    </div>
  )
}

/** One section's content, used by the side-nav layouts. */
export function SectionBody({ p, config, deviceId, view, startInForm }: { p: PortalState; config: ViewConfig; deviceId: string; view: PortalView; startInForm?: boolean }) {
  if (view === 'home')
    return <HomeView config={config} branding={p.branding} deviceId={deviceId} onGo={p.setView} onSync={p.sync} />
  if (view === 'catalog')
    return (
      <StoreView
        config={config}
        branding={p.branding}
        query={p.query}
        onQuery={p.setQuery}
        requestsOn={config.sections.requests}
        onRequest={(name) => {
          p.setPrefillApp(name || ' ')
          p.setView('requests')
        }}
      />
    )
  if (view === 'requests')
    return <RequestsHub config={config} branding={p.branding} deviceId={deviceId} preview={p.preview} prefillApp={p.prefillApp.trim()} startInForm={startInForm || !!p.prefillApp} onPrefillUsed={() => p.setPrefillApp('')} />
  if (view === 'notifications') return <NotificationsView branding={p.branding} who={p.device.audience} />
  if (view === 'chat') return <ChatView branding={p.branding} who={p.device.audience} />
  if (view === 'files') return <FilesView branding={p.branding} who={p.device.audience} />
  if (view === 'cast') return <CastView branding={p.branding} />
  if (view === 'device') return <DeviceView device={p.device} branding={p.branding} onSync={p.sync} synced={timeAgo(p.device.lastSync)} />
  if (view === 'more') {
    const rest = p.nav.filter((k) => !phoneTabs(p.nav).includes(k) && !TOP_BAR_VIEWS.includes(k))
    return <MoreView items={rest.map((k) => ({ key: k, ...NAV_META[k] }))} onGo={(k) => p.setView(k as PortalView)} accent={p.branding.accent} badges={p.badges} />
  }
  return <BookmarksView config={config} branding={p.branding} />
}

/** iPhone tab bar: up to four sections by priority, then More for the rest. Bell and avatar sit in the nav bar. */
export function phoneTabs(nav: PortalView[]): PortalView[] {
  const order: PortalView[] = ['home', 'catalog', 'chat', 'files', 'requests', 'bookmarks', 'cast']
  const ranked = order.filter((k) => nav.includes(k))
  return ranked.length <= 5 ? ranked : ranked.slice(0, 4)
}

/** Shared sidebar list, grouped. Each shell styles the rows its own way. */
export function NavList({ p, renderItem, compact }: { p: PortalState; renderItem: (k: PortalView) => React.ReactNode; compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-2' : 'space-y-4'}>
      {NAV_GROUPS.map((g, i) => {
        const items = g.items.filter((k) => p.nav.includes(k))
        if (!items.length) return null
        return (
          <div key={i}>
            {g.title && (compact ? <hr className="mx-2 mb-2 border-black/[0.06]" /> : <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">{g.title}</p>)}
            <ul className="space-y-0.5">{items.map((k) => <li key={k}>{renderItem(k)}</li>)}</ul>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Request an app, floating over the App Catalog only (where people go looking for apps and notice
 * one is missing). It starts wide with its label, folds into a circle while you scroll down, and
 * opens out again when you scroll up or point at it with a mouse.
 *
 * The width animates as a number (circle) to 'auto' (label), anchored on the right, so the button
 * grows to the left under a still pointer. No layout animation: that scales the whole button,
 * which squashed the text and shadow and made hover flicker.
 */
export function RequestFab({ p, scroller, size = 'mac', className }: { p: PortalState; scroller: React.RefObject<HTMLElement | null>; size?: 'mac' | 'touch'; className?: string }) {
  const [wide, setWide] = useState(true)
  const [hover, setHover] = useState(false)
  const managing = useManaging()
  const show = p.view === 'catalog' && p.config.sections.requests && !managing
  useEffect(() => {
    setWide(true)
    const el = scroller.current
    if (!el || !show) return
    let last = el.scrollTop
    const onScroll = () => {
      const y = el.scrollTop
      if (y < 40 || y < last - 8) setWide(true)
      else if (y > last + 8) setWide(false)
      last = y
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [scroller, show])
  // On a phone the screen is too small for a labelled pill, so it stays a circle
  const phone = useDevice() === 'phone'
  const open = !phone && (wide || hover)
  const accent = p.branding.accent
  const H = phone ? 52 : size === 'touch' ? 56 : 48
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          key="fab"
          initial={{ opacity: 0, y: 16, width: H }}
          animate={{ opacity: 1, y: 0, width: open ? 'auto' : H }}
          exit={{ opacity: 0, y: 16 }}
          whileTap={{ scale: 0.96 }}
          transition={{ default: SPRING_FAB, width: { type: 'spring', stiffness: 520, damping: 42 } }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
          onPointerLeave={() => setHover(false)}
          onClick={() => { p.setPrefillApp(' '); p.setView('requests') }}
          aria-label="Request an app"
          title={phone ? 'Request an app' : undefined}
          className={cn('absolute z-30 flex items-center overflow-hidden rounded-full font-semibold text-white outline-none ring-1 ring-white/20 focus-visible:ring-4 focus-visible:ring-white/60', size === 'touch' ? 'text-[15px]' : 'text-[13px]', className)}
          style={{ height: H, background: accent, boxShadow: `0 12px 28px -12px ${accent}, 0 4px 12px -4px rgba(15,23,42,0.3)` }}
        >
          <span className="flex shrink-0 items-center justify-center" style={{ width: H, height: H }}>
            <MessageSquarePlus className={size === 'touch' ? 'size-6' : 'size-5'} />
          </span>
          <motion.span animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 0.14, delay: open ? 0.06 : 0 }} className="-ml-1.5 whitespace-nowrap pr-5">
            Request an app
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
const SPRING_FAB = { type: 'spring' as const, stiffness: 420, damping: 34 }

/** Bell (notifications, with a quick view) and avatar (account and device) for every shell's top bar. */
export function TopActions({ p, size = 'mac', onOpen }: { p: PortalState; size?: 'mac' | 'touch'; onOpen?: (k: PortalView) => void }) {
  const open = onOpen ?? p.setView
  const n = p.badges.notifications ?? 0
  const touch = size === 'touch'
  const phone = useDevice() === 'phone'
  const [pop, setPop] = useState(false)
  const initials = p.device.user.split(' ').map((w) => w[0]).join('').slice(0, 2)
  return (
    <div className="relative flex shrink-0 items-center gap-1">
      <CastChip touch={touch} />
      {p.nav.includes('notifications') && (
        <button
          onClick={() => (phone ? open('notifications') : setPop((v) => !v))}
          aria-label={`Notifications${n ? `, ${n} new` : ''}`}
          aria-expanded={phone ? undefined : pop}
          className={cn('relative flex items-center justify-center rounded-lg text-slate-600 transition-colors', touch ? 'size-10 active:bg-black/5' : 'size-7 hover:bg-black/[0.05]', (pop || p.view === 'notifications') && 'bg-black/[0.06] text-slate-900')}
        >
          <Bell className={touch ? 'size-[22px]' : 'size-4'} />
          {n > 0 && <span className={cn('absolute flex items-center justify-center rounded-full bg-red-500 font-semibold text-white ring-2 ring-white', touch ? 'right-1 top-1 h-4 min-w-4 px-1 text-[9px]' : '-right-0.5 -top-0.5 h-3.5 min-w-3.5 px-0.5 text-[8px]')}>{n}</span>}
        </button>
      )}
      <AnimatePresence>{pop && <NoticePopover p={p} touch={touch} onClose={() => setPop(false)} onGo={(v) => { setPop(false); open(v) }} />}</AnimatePresence>
      <button onClick={() => open('device')} aria-label="Account and device" aria-pressed={p.view === 'device'} className={cn('flex items-center justify-center rounded-full font-semibold text-white ring-2 transition-shadow', touch ? 'size-9 text-[12px]' : 'size-7 text-[10px]', p.view === 'device' ? 'ring-black/20' : 'ring-transparent')} style={{ background: 'linear-gradient(140deg, #475569, #1e293b)' }}>
        {initials}
      </button>
    </div>
  )
}

/** Quick view under the bell: the latest few, one line each. A row opens that notification on the full page. */
function NoticePopover({ p, touch, onClose, onGo }: { p: PortalState; touch: boolean; onClose: () => void; onGo: (v: PortalView) => void }) {
  const s = useInbox()
  const box = useRef<HTMLDivElement>(null)
  const list = noticesFor(s, p.device.audience)
  const unread = list.filter((x) => !x.read).length
  const top = [...list].sort((a, b) => Number(a.read) - Number(b.read) || b.at.localeCompare(a.at)).slice(0, 5)
  useEffect(() => {
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest('[aria-label^="Notifications"]')) onClose() }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [onClose])
  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-label="Notifications"
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className={cn('absolute right-0 top-full z-50 mt-2 origin-top-right overflow-hidden rounded-2xl bg-white text-left shadow-[0_24px_48px_-16px_rgba(15,23,42,0.35)] ring-1 ring-black/10', touch ? 'w-[360px]' : 'w-[340px]')}
    >
      <div className="flex items-center gap-2 px-4 pb-2 pt-3">
        <p className="font-semibold text-slate-900">Notifications</p>
        {unread > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-[11px] font-medium tabular-nums text-slate-600">{unread} new</span>}
        {unread > 0 && (
          <button onClick={() => inbox.markAllRead(p.device.audience)} title="Mark all read" aria-label="Mark all read" className="ml-auto flex size-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <CheckCheck className="size-4" />
          </button>
        )}
      </div>
      {top.length === 0 ? (
        <p className="px-4 pb-6 pt-4 text-center text-slate-500">You’re all caught up.</p>
      ) : (
        <ul className="max-h-[300px] overflow-y-auto border-t border-slate-100">
          {top.map((x) => {
            const K = KIND[x.kind]
            return (
              <li key={x.id}>
                <button onClick={() => { inbox.markRead(x.id); openNoticeNext(x.id); onGo('notifications') }} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><K.icon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate', x.read ? 'text-slate-700' : 'font-semibold text-slate-900')}>{x.title}</span>
                    <span className="block truncate text-[12px] text-slate-500">{x.body}</span>
                    <span className="block text-[11px] text-slate-400">{timeAgo(x.at)}</span>
                  </span>
                  {!x.read && <span className="mt-2 size-2 shrink-0 rounded-full" style={{ background: p.branding.accent }} />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <button onClick={() => onGo('notifications')} className="flex w-full items-center justify-center gap-1 border-t border-slate-100 py-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
        View all <ChevronRight className="size-3.5" />
      </button>
    </motion.div>
  )
}

/** Animated wrapper so switching sections cross-fades. */
export function ViewFade({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={k === 'chat' ? 'h-full' : undefined}>
      {children}
    </motion.div>
  )
}
