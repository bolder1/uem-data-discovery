import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PanelLeft, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PortalConfig } from '@/proposed/portal/lib/types'
import { DeviceContext, SPRING } from './device'
import { CastLiveTag, CastOverlay } from './more-views'
import { SECTION_TONE, soft } from './tones'
import { BrandMark, EmptyPortal, NAV_META, NavList, RequestFab, SectionBody, TopActions, UpdateBanner, ViewFade, usePortal, type PortalLayout, type PortalView } from './shared'

export { BrandMark, DEFAULT_BRANDING, resolveBranding } from './shared'
export type { PortalView } from './shared'

export interface ShellProps {
  config: PortalConfig
  deviceId: string
  /** preview = inside the admin console: no submissions, no sync banner */
  mode?: 'live' | 'preview'
  layout?: PortalLayout
  initialView?: PortalView
  startInForm?: boolean
  className?: string
}

/** The portal as a macOS app window, with a grouped source-list sidebar (there are too many sections for tabs). */
export function MacPortal({ config, deviceId, mode = 'live', initialView, startInForm, className }: ShellProps) {
  const p = usePortal(config, deviceId, mode, initialView)
  const b = p.branding
  // Collapsed = icon rail, like Finder and Mail when the window is narrow or you want more room.
  const [collapsed, setCollapsed] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  return (
    <DeviceContext.Provider value="mac">
      <div
        className={cn('relative flex h-full w-full flex-col overflow-hidden rounded-xl bg-white text-[13px] text-slate-900 shadow-2xl ring-1 ring-black/10', className)}
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif' }}
      >
        <div className="flex min-h-0 flex-1">
          {/* Source-list sidebar, full height with the traffic lights on top, as in modern macOS apps */}
          <motion.aside animate={{ width: collapsed ? 76 : 224 }} transition={SPRING} className="flex shrink-0 flex-col overflow-hidden bg-[#f4f4f6]/95 px-2.5 pb-3">
            <div className={cn('flex h-11 shrink-0 items-center', collapsed ? 'gap-1.5 px-1' : 'gap-2 px-1.5')}>
              <span className="size-3 rounded-full bg-[#ff5f57] ring-1 ring-black/10" />
              <span className="size-3 rounded-full bg-[#febc2e] ring-1 ring-black/10" />
              <span className="size-3 rounded-full bg-[#28c840] ring-1 ring-black/10" />
            </div>
            <div className="mb-3 flex items-center gap-2 px-1.5">
              <BrandMark branding={b} />
              {!collapsed && <span className="truncate text-[13px] font-semibold">{b.portalName}</span>}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <NavList
                p={p}
                compact={collapsed}
                renderItem={(k) => {
                  const M = NAV_META[k]
                  const on = p.view === k
                  const n = p.badges[k] ?? 0
                  return (
                    <button onClick={() => p.setView(k)} title={collapsed ? M.label : undefined} aria-label={M.label} className={cn('relative flex w-full items-center gap-2 rounded-md px-2 py-[5px] text-left transition-colors', collapsed && 'justify-center py-2', on ? 'font-medium' : 'hover:bg-black/[0.04]')}>
                      {on && <motion.span layoutId={`mac-nav-${deviceId}-${mode}`} transition={SPRING} className="absolute inset-0 rounded-md bg-black/[0.08]" />}
                      <span className={cn('relative flex shrink-0 items-center justify-center rounded-[6px] transition-colors', collapsed ? 'size-7' : 'size-5')} style={{ background: on ? b.accent : soft(SECTION_TONE[k], 10), color: on ? '#fff' : SECTION_TONE[k] }}>
                        <M.icon className={collapsed ? 'size-4' : 'size-3'} strokeWidth={2.2} />
                      </span>
                      {collapsed ? n > 0 && k !== 'requests' && <span className="absolute right-1.5 top-1 size-2 rounded-full ring-2 ring-[#f4f4f6]" style={{ background: b.accent }} /> : <span className="relative flex-1 truncate">{M.label}</span>}
                      {k === 'cast' && <CastLiveTag compact={collapsed} />}
                      {!collapsed && n > 0 && <span className={cn('relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-medium tabular-nums', 'bg-black/[0.07] text-slate-600')}>{n}</span>}
                    </button>
                  )
                }}
              />
            </div>
          </motion.aside>

          <section className="flex min-w-0 flex-1 flex-col border-l border-black/[0.06] bg-white">
            {/* Unified toolbar */}
            <div className="flex h-11 shrink-0 items-center gap-3 border-b border-black/[0.06] px-4">
              <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'} aria-pressed={!collapsed} title={collapsed ? 'Show sidebar' : 'Hide sidebar'} className="-ml-1.5 flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-black/[0.05]"><PanelLeft className="size-4" /></button>
              <p className="text-[13px] font-semibold text-slate-800">{p.view ? NAV_META[p.view].label : ''}</p>
              <div className="ml-auto flex items-center gap-2">
                {p.nav.includes('catalog') && (
                  <label className="relative flex h-7 w-56 items-center gap-1.5 rounded-md bg-black/[0.05] px-2 text-slate-500">
                    <Search className="size-3.5" />
                    <input value={p.query} onChange={(e) => { p.setQuery(e.target.value); p.setView('catalog') }} placeholder="Search apps" className="w-full bg-transparent text-[12px] outline-none placeholder:text-slate-400" />
                  </label>
                )}
                <TopActions p={p} />
              </div>
            </div>
            <UpdateBanner p={p} />
            <div className="relative min-h-0 flex-1">
            <div ref={scroller} className="absolute inset-0 overflow-y-auto pb-16">
              {p.view === null ? (
                <EmptyPortal />
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <ViewFade k={p.view}>
                    <SectionBody p={p} config={p.config} deviceId={deviceId} view={p.view} startInForm={startInForm} />
                  </ViewFade>
                </AnimatePresence>
              )}
            </div>
            <RequestFab p={p} scroller={scroller} className="bottom-5 right-5" />
            </div>
          </section>
        </div>
        <CastOverlay onChat={p.nav.includes('chat') ? () => p.setView('chat') : undefined} />
      </div>
    </DeviceContext.Provider>
  )
}

