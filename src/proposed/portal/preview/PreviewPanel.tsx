import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Columns3, GraduationCap, Laptop, Maximize2, MousePointerClick, Presentation, Smartphone, Tablet, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import { demoDeviceId } from '@/proposed/portal/lib/state'
import type { Audience, Platform, PortalConfig } from '@/proposed/portal/lib/types'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { MacPortal, type PortalView, type ShellProps } from './MacPortal'
import { IPadPortal, PhonePortal } from './TouchPortals'
import { ScaledFrame } from './ScaledFrame'

/** Design size of each device frame, in CSS px, before ScaledFrame fits it to the column. */
export const FRAME: Record<Platform, { w: number; h: number }> = {
  macOS: { w: 1280, h: 800 }, // a 16:10 laptop screen, visibly larger than the iPad
  iPadOS: { w: 1080, h: 760 },
  iOS: { w: 390, h: 800 },
}

/** Demo device shown for each platform + role, in the preview and the admin's "view as" picker: a real UEM device. */
export function useDemoDevice() {
  const { devices } = useStore()
  return (platform: Platform, who: Audience) => demoDeviceId(devices, platform, who)
}

/** Picks the shell that matches a platform. */
export function DevicePortal({ platform, ...props }: ShellProps & { platform: Platform }) {
  const layout = props.layout ?? props.config.layout
  if (platform === 'iPadOS') return <IPadPortal {...props} layout={layout} />
  if (platform === 'iOS') return <PhonePortal {...props} layout={layout} />
  return <MacPortal {...props} layout={layout} />
}

type Opt<T> = { key: T; label: string; icon: typeof Laptop }
const PLATFORMS: Opt<Platform>[] = [
  { key: 'macOS', label: 'Mac', icon: Laptop },
  { key: 'iPadOS', label: 'iPad', icon: Tablet },
  { key: 'iOS', label: 'iPhone', icon: Smartphone },
]
const ROLES: Opt<Audience>[] = [
  { key: 'student', label: 'Student', icon: GraduationCap },
  { key: 'teacher', label: 'Teacher', icon: Presentation },
]

export function Segmented<T extends string>({ value, onChange, options, id, dark }: { value: T; onChange: (v: T) => void; options: { key: T; label: string; icon?: typeof Laptop }[]; id: string; dark?: boolean }) {
  return (
    <div className={cn('flex rounded-lg p-0.5 text-xs', dark ? 'bg-white/10' : 'bg-slate-100')}>
      {options.map((o) => (
        <button key={o.key} type="button" onClick={() => onChange(o.key)} aria-pressed={value === o.key} className={cn('relative flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors', value === o.key ? (dark ? 'text-slate-900' : 'text-slate-900') : dark ? 'text-white/70 hover:text-white' : 'text-slate-500 hover:text-slate-800')}>
          {value === o.key && <motion.span layoutId={id} transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-md bg-white shadow-sm" />}
          {o.icon && <o.icon className="relative size-3.5" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/** One device on the preview stage: fades and lifts in when the device changes. */
function Stage({ platform, role, config, view, startInForm, maxPhone = 300 }: { platform: Platform; role: Audience; config: PortalConfig; view?: PortalView; startInForm?: boolean; maxPhone?: number }) {
  const demoDevice = useDemoDevice()
  const f = FRAME[platform]
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={platform}
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="mx-auto w-full"
        style={{ maxWidth: platform === 'iOS' ? maxPhone : undefined }}
      >
        <ScaledFrame width={f.w} height={f.h}>
          <DevicePortal key={`${platform}-${role}-${view}`} platform={platform} config={config} deviceId={demoDevice(platform, role)} mode="preview" initialView={view} startInForm={startInForm} />
        </ScaledFrame>
      </motion.div>
    </AnimatePresence>
  )
}

/** Brief "Updated" flash whenever the previewed config changes, so edits feel connected to the preview. */
function useChangePulse(value: unknown) {
  const [n, setN] = useState(0)
  const first = useRef(true)
  const json = JSON.stringify(value)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setN((x) => x + 1)
  }, [json])
  return n
}

const STAGE_BG = 'bg-[radial-gradient(circle,#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-[#eef2f7]'

/** Live preview of the admin's draft (or what's live), on any device, as a student or a teacher. */
export function PreviewPanel({ view, title = 'Live preview', startInForm, config }: { view?: PortalView; title?: string; startInForm?: boolean; config?: PortalConfig }) {
  const { draft, latest, hasUnpublished } = useStore()
  const [platform, setPlatform] = useState<Platform>('macOS')
  const [role, setRole] = useState<Audience>('student')
  const [expanded, setExpanded] = useState(false)
  const shown = config ?? draft
  const pulse = useChangePulse(shown)

  // Role is secondary: a quiet "View as" menu rather than a headline toggle.
  const controls = (dark?: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors', dark ? 'text-white/70 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800')}>
        View as <span className={cn('font-medium', dark ? 'text-white' : 'text-slate-800')}>{role === 'student' ? 'student' : 'teacher'}</span>
        <ChevronDown className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {ROLES.map((r) => (
          <DropdownMenuItem key={r.key} onSelect={() => setRole(r.key)}>
            {r.icon && <r.icon />} {r.label}
            {role === r.key && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4 xl:self-start">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative size-2 rounded-full bg-emerald-500" />
          </span>
          <p className="text-sm font-medium text-slate-800">{title}</p>
          <AnimatePresence>
            {pulse > 0 && (
              <motion.span key={pulse} initial={{ opacity: 0, y: 4 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ duration: 1.6, times: [0, 0.1, 0.7, 1] }} className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                Updated
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setExpanded(true)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Expand preview" title="Expand">
            <Maximize2 className="size-4" />
          </button>
        </div>
      </div>

      {/* Device rail */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2">
        <Segmented id="pv-platform" value={platform} onChange={setPlatform} options={PLATFORMS} />
        {controls()}
      </div>

      <div className={cn('relative p-5', STAGE_BG)}>
        <motion.div key={pulse} initial={{ boxShadow: '0 0 0 0 rgba(37,99,235,0)' }} animate={pulse ? { boxShadow: ['0 0 0 0 rgba(37,99,235,.35)', '0 0 0 10px rgba(37,99,235,0)'] } : {}} transition={{ duration: 0.8 }} className="rounded-xl">
          <Stage platform={platform} role={role} config={shown} view={view} startInForm={startInForm} />
        </motion.div>
      </div>
      <p className="px-4 py-2 text-xs text-slate-500">
        <MousePointerClick className="mr-1 inline size-3.5 align-[-2px] text-slate-400" />It’s interactive. {hasUnpublished ? 'Includes changes you haven’t published yet.' : `Matches what devices have (version ${latest.version}).`}
      </p>

      <ExpandedPreview open={expanded} onOpenChange={setExpanded} config={shown} role={role} view={view} startInForm={startInForm} initial={platform} controls={controls(true)} />
    </div>
  )
}

/** Full-screen preview stage: one device large, or every device side by side. */
function ExpandedPreview({ open, onOpenChange, config, role, view, startInForm, initial, controls }: { open: boolean; onOpenChange: (v: boolean) => void; config: PortalConfig; role: Audience; view?: PortalView; startInForm?: boolean; initial: Platform; controls: React.ReactNode }) {
  const demoDevice = useDemoDevice()
  const [mode, setMode] = useState<Platform | 'all'>(initial)
  useEffect(() => { if (open) setMode(initial) }, [open, initial])
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex h-[92vh] max-w-[96vw] flex-col gap-0 overflow-hidden border-0 bg-slate-900 p-0 sm:max-w-[96vw]">
        <DialogTitle className="sr-only">Portal preview</DialogTitle>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented dark id="xp-platform" value={mode} onChange={setMode} options={[...PLATFORMS, { key: 'all' as const, label: 'All devices', icon: Columns3 }]} />
            {controls}
          </div>
          <button onClick={() => onOpenChange(false)} className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close preview"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(ellipse_at_30%_0%,#334155,transparent_60%),#0f172a] p-8">
          {mode === 'all' ? (
            <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,0.6fr)] items-start gap-6">
              {(['macOS', 'iPadOS', 'iOS'] as Platform[]).map((p, i) => (
                <motion.div key={p} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 260, damping: 28 }}>
                  <p className="mb-2 text-center text-xs font-medium text-white/50">{PLATFORMS[i].label}</p>
                  <ScaledFrame width={FRAME[p].w} height={FRAME[p].h}>
                    <DevicePortal platform={p} config={config} deviceId={demoDevice(p, role)} mode="preview" initialView={view} startInForm={startInForm} />
                  </ScaledFrame>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="mx-auto" style={{ maxWidth: mode === 'iOS' ? 420 : 1200 }}>
              <Stage platform={mode} role={role} config={config} view={view} startInForm={startInForm} maxPhone={420} />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
