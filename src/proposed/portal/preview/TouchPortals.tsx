import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BatteryFull, ChevronLeft, Menu, Search, Signal, Wifi, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { timeAgo } from '@/proposed/portal/lib/format'
import { DeviceContext, PhoneBackContext, SPRING, ThumbSlotContext, type PhoneBack } from './device'
import type { ShellProps } from './MacPortal'
import { CastLiveTag, CastOverlay } from './more-views'
import { SECTION_TONE, soft } from './tones'
import { BrandMark, EmptyPortal, NAV_META, NavList, RequestFab, SectionBody, TOP_BAR_VIEWS, TopActions, UpdateBanner, ViewFade, phoneTabs, usePortal, type PortalView } from './shared'

const SYSTEM_FONT = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif' }

function StatusBar({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <div className={cn('flex h-7 shrink-0 items-center justify-between px-6 text-[12px] font-semibold', dark ? 'text-white' : 'text-slate-900', className)}>
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <Signal className="size-3.5" />
        <Wifi className="size-3.5" />
        <BatteryFull className="size-4" />
      </span>
    </div>
  )
}

/* ───────────── iPadOS ───────────── */

/**
 * iPad in landscape. With this many sections a tab bar won't fit, so navigation lives in a
 * menu: a compact top bar with a menu button opens the full list as a slide-over from the left.
 * The macOS-only portal name is NOT used here: iPad shows the standard app name.
 */
export function IPadPortal({ config, deviceId, mode = 'live', initialView, startInForm, className }: ShellProps) {
  const p = usePortal(config, deviceId, mode, initialView)
  const padScroller = useRef<HTMLElement>(null)
  const b = p.branding
  const [menu, setMenu] = useState(false)
  const go = (k: PortalView) => { p.setView(k); setMenu(false) }
  return (
    <DeviceContext.Provider value="ipad">
      <div className={cn('touch-frame h-full w-full rounded-[34px] bg-slate-900 p-3 shadow-2xl', className)} style={SYSTEM_FONT}>
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[24px] bg-white text-[13px] text-slate-900">
          <StatusBar />
          {/* Top bar: menu, page title, search and a shortcut to notifications */}
          <div className="flex h-14 shrink-0 items-center gap-2 border-b border-black/[0.06] px-3">
            <button onClick={() => setMenu(true)} className="flex size-10 items-center justify-center rounded-xl active:bg-black/5" style={{ color: b.accent }} aria-label="Open menu">
              <Menu className="size-6" />
            </button>
            <BrandMark branding={b} size={28} />
            <p className="truncate text-[17px] font-semibold tracking-tight">{p.view ? NAV_META[p.view].label : 'Self Service'}</p>
            <div className="ml-auto flex items-center gap-1">
              {p.nav.includes('catalog') && (
                <label className="flex h-9 w-56 items-center gap-2 rounded-xl bg-black/[0.05] px-3 text-slate-500">
                  <Search className="size-4" />
                  <input value={p.query} onChange={(e) => { p.setQuery(e.target.value); p.setView('catalog') }} placeholder="Search apps" className="w-full bg-transparent text-[14px] outline-none placeholder:text-slate-400" />
                </label>
              )}
              <TopActions p={p} size="touch" onOpen={go} />
            </div>
          </div>
          <UpdateBanner p={p} />
          <div className="relative min-h-0 flex-1">
          <section ref={padScroller} className="absolute inset-0 overflow-y-auto pb-20">
            {p.view === null ? (
              <EmptyPortal />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <ViewFade k={p.view}>
                  <SectionBody p={p} config={p.config} deviceId={deviceId} view={p.view} startInForm={startInForm} />
                </ViewFade>
              </AnimatePresence>
            )}
          </section>
          <RequestFab p={p} scroller={padScroller} size="touch" className="bottom-6 right-6" />
          </div>
          <div className="flex h-5 shrink-0 items-center justify-center"><span className="h-1 w-32 rounded-full bg-slate-900/80" /></div>

          {/* Slide-over menu */}
          <AnimatePresence>
            {menu && (
              <>
                <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)} className="absolute inset-0 z-30 bg-slate-900/25" />
                <motion.aside key="menu" initial={{ x: -320 }} animate={{ x: 0 }} exit={{ x: -320 }} transition={SPRING} className="absolute inset-y-0 left-0 z-40 flex w-80 flex-col bg-[#f7f7f9] px-3 pb-5 pt-8 shadow-2xl">
                  <div className="mb-4 flex items-center gap-2.5 px-2">
                    <BrandMark branding={b} size={34} />
                    <span className="flex-1 text-[18px] font-bold tracking-tight">Self Service</span>
                    <button onClick={() => setMenu(false)} className="flex size-9 items-center justify-center rounded-full bg-black/[0.05] text-slate-600" aria-label="Close menu"><X className="size-4" /></button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <NavList
                      p={p}
                      renderItem={(k) => {
                        const M = NAV_META[k]
                        const on = p.view === k
                        const n = p.badges[k] ?? 0
                        return (
                          <button onClick={() => go(k)} className={cn('relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px]', on ? 'font-semibold text-slate-900' : 'text-slate-700 active:bg-black/5')}>
                            {on && <motion.span layoutId={`ipad-nav-${deviceId}-${mode}`} transition={SPRING} className="absolute inset-0 rounded-xl bg-black/[0.06]" />}
                            <span className="relative flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-colors" style={{ background: on ? b.accent : soft(SECTION_TONE[k], 10), color: on ? '#fff' : SECTION_TONE[k] }}>
                              <M.icon className="size-4" strokeWidth={2.2} />
                            </span>
                            <span className="relative flex-1">{M.label}</span>
                            {k === 'cast' && <CastLiveTag />}
                            {n > 0 && <span className={cn('relative rounded-full px-2 text-[12px] tabular-nums', k === 'requests' ? 'bg-black/[0.07] text-slate-600' : 'bg-red-500 text-white')}>{n}</span>}
                          </button>
                        )
                      }}
                    />
                  </div>
                  <button onClick={() => go('device')} className="mt-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-left ring-1 ring-black/5 active:bg-slate-50">
                    <span className="flex size-9 items-center justify-center rounded-full bg-slate-200 text-[12px] font-semibold text-slate-700">{p.device.user.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                    <div className="min-w-0 text-[12px] leading-snug">
                      <p className="truncate font-semibold text-slate-800">{p.device.user}</p>
                      <p className="truncate text-slate-500">{p.preview ? 'Draft preview' : `Synced ${timeAgo(p.device.lastSync)}`}</p>
                    </div>
                  </button>
                </motion.aside>
              </>
            )}
          </AnimatePresence>
          <CastOverlay onChat={p.nav.includes('chat') ? () => p.setView('chat') : undefined} />
        </div>
      </div>
    </DeviceContext.Provider>
  )
}

/* ───────────── iOS ───────────── */

/**
 * iPhone. A floating Liquid Glass tab bar (iOS 26 style) in thumb reach: four tabs by priority
 * plus More for the rest. Content scrolls underneath the glass.
 */
export function PhonePortal({ config, deviceId, mode = 'live', initialView, startInForm, className }: ShellProps) {
  const p = usePortal(config, deviceId, mode, initialView)
  const phoneScroller = useRef<HTMLElement>(null)
  const b = p.branding
  const tabs = phoneTabs(p.nav)
  const hasMore = p.nav.some((k) => !tabs.includes(k) && !TOP_BAR_VIEWS.includes(k))
  const bar: PortalView[] = hasMore ? [...tabs, 'more'] : tabs
  const moreItems = p.nav.filter((k) => !tabs.includes(k) && !TOP_BAR_VIEWS.includes(k))
  const moreBadge = moreItems.reduce((n, k) => n + (k === 'requests' ? 0 : p.badges[k] ?? 0), 0)
  // Bell and avatar pages open over the current tab and go back to it.
  const [from, setFrom] = useState<PortalView>('home')
  const openTop = (k: PortalView) => { if (p.view && !TOP_BAR_VIEWS.includes(p.view)) setFrom(p.view); p.setView(k) }
  const onTop = !!p.view && TOP_BAR_VIEWS.includes(p.view)
  const inMore = !!p.view && moreItems.includes(p.view)
  // More opens as a bottom sheet over the current screen, not as a page of its own
  const [sheet, setSheet] = useState(false)
  // A page picked from More is pushed: it remembers the tab underneath so Back returns there
  const pick = (k: PortalView) => {
    if (k === 'more') return setSheet(true)
    setSheet(false)
    if (moreItems.includes(k) && p.view && tabs.includes(p.view)) setFrom(p.view)
    p.setView(k)
  }
  // Pushed pages (from More, the bell or the avatar) get a back button and no tab bar, like iOS
  const pushed = onTop || inMore
  // A page showing a sub-screen (e.g. the request form) can point Back at its own list
  const [backOv, setBackOv] = useState<PhoneBack>(null)
  const backTo: PortalView = tabs.includes(from) ? from : 'home'
  // Thumb-reach footer: pages put their main action here; content pads itself to clear it
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const [footH, setFootH] = useState(0)
  useEffect(() => {
    if (!slot) return
    const ro = new ResizeObserver(() => setFootH(slot.children.length ? slot.offsetHeight : 0))
    const mo = new MutationObserver(() => setFootH(slot.children.length ? slot.offsetHeight : 0))
    ro.observe(slot); mo.observe(slot, { childList: true })
    return () => { ro.disconnect(); mo.disconnect() }
  }, [slot])
  const current = sheet ? 'more' : onTop ? (tabs.includes(from) ? from : 'more') : inMore ? 'more' : p.view
  return (
    <DeviceContext.Provider value="phone">
      <div className={cn('touch-frame h-full w-full rounded-[52px] bg-slate-900 p-3 shadow-2xl', className)} style={SYSTEM_FONT}>
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[42px] bg-white text-[13px] text-slate-900">
          {/* Dynamic Island */}
          <span className="absolute left-1/2 top-2.5 z-20 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-black" />
          <StatusBar className="h-12 pt-1" />
          {/* Compact nav bar: back or brand on the left, bell and avatar on the right. Pages keep their own large titles. */}
          <div className="flex h-11 shrink-0 items-center gap-2 px-3">
            {backOv || pushed ? (
              <button onClick={() => (backOv ? backOv.go() : p.setView(backTo))} className="-ml-1 inline-flex items-center text-[16px]" style={{ color: b.accent }}>
                <ChevronLeft className="size-6" /> {backOv ? backOv.label : NAV_META[backTo].short}
              </button>
            ) : (
              <span className="flex items-center gap-2"><BrandMark branding={b} size={26} /><span className="text-[15px] font-semibold">Self Service</span></span>
            )}
            <span className="ml-auto" />
            <TopActions p={p} size="touch" onOpen={openTop} />
          </div>
          <UpdateBanner p={p} />

          <section ref={phoneScroller} className="min-h-0 flex-1 overflow-y-auto">
            {p.view === null ? (
              <EmptyPortal />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <ViewFade k={p.view}>
                  <ThumbSlotContext.Provider value={slot}>
                    <PhoneBackContext.Provider value={setBackOv}>
                      <SectionBody p={p} config={p.config} deviceId={deviceId} view={p.view} startInForm={startInForm} />
                    </PhoneBackContext.Provider>
                  </ThumbSlotContext.Provider>
                  {p.view !== 'chat' && <div style={{ height: (pushed ? 24 : 120) + footH }} />}
                </ViewFade>
              </AnimatePresence>
            )}
          </section>
          {!footH && <RequestFab p={p} scroller={phoneScroller} size="touch" className="bottom-[104px] right-4" />}

          {/* Thumb-reach footer: at the bottom on pushed pages, just above the tab bar elsewhere */}
          <div
            ref={setSlot}
            className={cn('pointer-events-none absolute inset-x-0 z-20 px-4 empty:hidden', pushed ? 'bottom-0 bg-gradient-to-t from-white via-white/95 to-white/0 pb-9 pt-5' : 'bottom-[100px] pb-2')}
          />

          {bar.length > 1 && !pushed && (
            <nav
              className="absolute inset-x-3 bottom-7 z-20 flex items-center justify-around rounded-[30px] bg-white/55 p-1.5 ring-1 ring-white/70 backdrop-blur-2xl backdrop-saturate-[1.8]"
              style={{ boxShadow: '0 10px 30px -10px rgba(15,23,42,0.35), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(15,23,42,0.06)' }}
            >
              {bar.map((k) => {
                const M = NAV_META[k]
                const on = current === k
                const n = k === 'more' ? moreBadge : k === 'requests' ? 0 : p.badges[k] ?? 0
                return (
                  <button key={k} onClick={() => pick(k)} className="relative flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold" style={{ color: on ? b.accent : '#334155' }}>
                    {on && <motion.span layoutId={`glass-${deviceId}-${mode}`} transition={SPRING} className="absolute inset-0 rounded-[24px] bg-black/[0.06] ring-1 ring-white/60" style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)' }} />}
                    <span className="relative">
                      <M.icon className="size-[22px]" strokeWidth={on ? 2.3 : 1.9} />
                      {n > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold text-white">{n}</span>}
                    </span>
                    <span className="relative">{M.short}</span>
                  </button>
                )
              })}
            </nav>
          )}

          {/* More: bottom sheet with a grabber; drag down or tap outside to close */}
          <AnimatePresence>
            {sheet && (
              <>
                <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} className="absolute inset-0 z-30 bg-slate-900/30" />
                <motion.div
                  key="sheet"
                  role="dialog"
                  aria-label="More"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 40 }}
                  drag="y"
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.6 }}
                  onDragEnd={(_, i) => { if (i.offset.y > 80 || i.velocity.y > 500) setSheet(false) }}
                  className="absolute inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-[#f7f7f9] px-4 pb-9 pt-2 shadow-[0_-12px_40px_-12px_rgba(15,23,42,0.35)]"
                >
                  <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-slate-300" />
                  <div className="mb-3 flex items-center justify-between px-1">
                    <p className="text-[20px] font-bold tracking-tight">More</p>
                    <button onClick={() => setSheet(false)} aria-label="Close" className="flex size-8 items-center justify-center rounded-full bg-black/[0.06] text-slate-600"><X className="size-4" /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {moreItems.map((k) => {
                      const M = NAV_META[k]
                      const on = p.view === k
                      const n = p.badges[k] ?? 0
                      return (
                        <button key={k} onClick={() => pick(k)} title={M.sub} className="relative flex flex-col items-center gap-2 rounded-2xl bg-white px-2 pb-3 pt-4 ring-1 ring-black/[0.05] active:scale-[0.97] active:bg-slate-50">
                          <span className="flex size-11 items-center justify-center rounded-[12px]" style={on ? { background: b.accent, color: '#fff' } : { background: '#f1f5f9', color: '#475569' }}><M.icon className="size-5" /></span>
                          <span className="w-full truncate text-center text-[13px] font-medium text-slate-900">{M.label}</span>
                          {n > 0 && <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">{n}</span>}
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex h-6 items-center justify-center"><span className="h-1 w-28 rounded-full bg-slate-900" /></div>
          <CastOverlay onChat={p.nav.includes('chat') ? () => p.setView('chat') : undefined} />
        </div>
      </div>
    </DeviceContext.Provider>
  )
}
