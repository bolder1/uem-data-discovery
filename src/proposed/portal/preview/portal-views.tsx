import { useId, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, AlertTriangle, ArrowUpRight, Bookmark, Cast, Cpu, Laptop, ShieldCheck, Smartphone, Tablet, Wifi, WifiOff, Check, CheckCircle2, ChevronDown, ChevronRight, Clock, Download, LayoutGrid, List, MessageSquarePlus, MessagesSquare, RefreshCw, Search, Sparkles, Star, XCircle, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import { hostOf, timeAgo } from '@/proposed/portal/lib/format'
import { bookmarkIcon } from '@/proposed/portal/lib/icons'
import { validateRequest, type Answers } from '@/proposed/portal/lib/validate'
import type { AppRequest, Audience, Branding, CatalogApp, ViewConfig as PortalConfig, Platform, RequestStatus } from '@/proposed/portal/lib/types'
import { noticesFor, threadsFor, useInbox } from './inbox'
import { AppLogo } from '@/proposed/portal/components/AppLogo'
import { LinksArt, RequestArt, SearchArt } from '@/proposed/portal/components/Illustrations'
import { SPRING, useDevice , useThumbSlot } from './device'
import { ThumbAction, usePhoneBack } from './thumb-action'
import { SECTION_TONE, soft } from './tones'
import { APP_LIBRARY } from '@/proposed/portal/lib/sample-data'

const PLATFORM: Record<string, Platform> = { mac: 'macOS', ipad: 'iPadOS', phone: 'iOS' }

/* ───────────── App Catalog ───────────── */

export type InstallState = 'idle' | 'installing' | 'installed'
export type AppBusy = 'updating' | 'removing'

/**
 * What's on this device, shared by the store, app pages and Manage apps. A tiny store that every
 * screen subscribes to, so removing an app in Manage flips it back to Install in the store at once.
 */
const installs = new Map<string, InstallState>()
const busy = new Map<string, AppBusy>()
const updates = new Set<string>()
const required = new Set<string>()
const installedAt = new Map<string, number>()
let seeded = false
let version = 0
const listeners = new Set<() => void>()
const changed = () => { version++; listeners.forEach((f) => f()) }

/** Demo device: about half the catalog already installed, a few required by the admin, a few with updates. */
export function seedInstalls(apps: CatalogApp[]) {
  if (seeded || !apps.length) return
  seeded = true
  apps.forEach((a, i) => {
    if (i % 2 !== 0) return
    installs.set(a.id, 'installed')
    installedAt.set(a.id, Date.now() - (i + 1) * 864e5 * 3)
    if (i % 6 === 0) required.add(a.id)
    if (i % 4 === 2 || i === 4) updates.add(a.id)
  })
}

export function useInstall() {
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => version)
  return {
    state: (id: string): InstallState => installs.get(id) ?? 'idle',
    busy: (id: string) => busy.get(id),
    hasUpdate: (id: string) => updates.has(id),
    isRequired: (id: string) => required.has(id),
    installedAt: (id: string) => installedAt.get(id) ?? 0,
    install: (id: string) => {
      installs.set(id, 'installing'); changed()
      setTimeout(() => { installs.set(id, 'installed'); installedAt.set(id, Date.now()); changed() }, 1800)
    },
    update: (id: string) => {
      if (busy.has(id)) return
      busy.set(id, 'updating'); changed()
      setTimeout(() => { busy.delete(id); updates.delete(id); changed() }, 1600 + Math.random() * 900)
    },
    remove: (id: string) => {
      if (required.has(id)) return
      busy.set(id, 'removing'); changed()
      setTimeout(() => { busy.delete(id); installs.delete(id); updates.delete(id); installedAt.delete(id); changed() }, 900)
    },
  }
}

export function CatalogView({ config, branding, query, onQuery, requestsOn, onRequest }: { config: PortalConfig; branding: Branding; query: string; onQuery?: (q: string) => void; requestsOn: boolean; onRequest: (name: string) => void }) {
  const device = useDevice()
  const phone = device === 'phone'
  const [, bump] = useState(0)
  const [category, setCategory] = useState('All')
  const [mode, setMode] = useState<'list' | 'cards'>('list')
  const apps = config.catalog.filter((a) => a.platforms.includes(PLATFORM[device]))
  const categories = ['All', ...Array.from(new Set(apps.map((a) => a.category))).sort()]
  const q = query.trim().toLowerCase()
  const shown = apps.filter((a) => (category === 'All' || a.category === category) && (!q || `${a.name} ${a.publisher} ${a.category}`.toLowerCase().includes(q)))
  const featured = apps.filter((a) => a.featured)

  const install = (id: string) => {
    installs.set(id, 'installing')
    bump((n) => n + 1)
    setTimeout(() => {
      installs.set(id, 'installed')
      bump((n) => n + 1)
    }, 1800)
  }

  return (
    <div>
      {/* Hero */}
      <div className={cn(phone ? 'px-4 pt-3' : '')}>
        <div
          className={cn('relative overflow-hidden text-white', phone ? 'rounded-2xl px-5 pb-6 pt-6' : device === 'ipad' ? 'px-7 pb-8 pt-8' : 'px-8 pb-7 pt-8')}
          style={{ background: `linear-gradient(135deg, ${branding.accent}, ${branding.accent}cc 55%, #0f172a)` }}
        >
          <motion.div className="absolute -right-10 -top-16 size-56 rounded-full bg-white/10" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.div className="absolute right-24 top-20 size-24 rounded-full bg-white/10" animate={{ y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className={cn('relative font-bold tracking-tight', phone ? 'text-[22px] leading-tight' : 'text-[24px]')}>
            {branding.heading}
          </motion.h2>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }} className="relative mt-1 max-w-md text-[13px] text-white/85">
            {branding.subheading}
          </motion.p>
        </div>
      </div>

      <div className={cn('space-y-6', phone ? 'px-4 py-5' : device === 'ipad' ? 'px-7 py-6' : 'px-8 py-6')}>
        {/* Phone: search lives in the page, not a title bar */}
        {phone && onQuery && (
          <label className="flex h-9 items-center gap-2 rounded-xl bg-slate-100 px-3 text-slate-500">
            <Search className="size-4" />
            <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search apps" className="w-full bg-transparent text-[14px] outline-none placeholder:text-slate-400" />
          </label>
        )}

        {!q && category === 'All' && featured.length > 0 && (
          <section>
            <h3 className="mb-3 flex items-center gap-1.5 text-[15px] font-semibold">
              <Sparkles className="size-4" style={{ color: branding.accent }} /> Recommended for you
            </h3>
            <div className={cn(phone ? '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1' : 'grid gap-3', device === 'mac' && 'grid-cols-3', device === 'ipad' && 'grid-cols-3')}>
              {featured.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING, delay: i * 0.05 }}
                  whileHover={{ y: -3 }}
                  className={cn('rounded-2xl bg-slate-50 ring-1 ring-black/5 transition-shadow hover:shadow-md', phone ? 'w-[78%] shrink-0 snap-start p-4' : 'flex items-center gap-3 p-3')}
                >
                  {phone ? (
                    <>
                      <div className="flex items-center gap-3">
                        <AppLogo name={a.name} size={52} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{a.name}</p>
                          <p className="truncate text-[12px] text-slate-500">{a.category}</p>
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-2 text-[12px] text-slate-600">{a.description}</p>
                      <div className="mt-3"><InstallButton state={installs.get(a.id) ?? 'idle'} accent={branding.accent} onClick={() => install(a.id)} /></div>
                    </>
                  ) : (
                    <>
                      <AppLogo name={a.name} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{a.name}</p>
                        <p className="truncate text-[11px] text-slate-500">{a.category}</p>
                      </div>
                      <InstallButton state={installs.get(a.id) ?? 'idle'} accent={branding.accent} onClick={() => install(a.id)} />
                    </>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-3 flex items-center gap-2">
          <div className={cn('no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto', phone && '-mx-4 px-4')}>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn('relative shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors', category === c ? 'text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
              >
                {category === c && <motion.span layoutId={`cat-pill-${device}`} transition={SPRING} className="absolute inset-0 rounded-full" style={{ background: branding.accent }} />}
                <span className="relative">{c}</span>
              </button>
            ))}
          </div>
          {!phone && <MiniToggle mode={mode} onChange={setMode} />}
          </div>

          {shown.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-slate-50 px-6 py-10 text-center text-slate-500">
              <div className="mb-2 flex justify-center"><SearchArt accent={branding.accent} size={120} /></div>
              <p className="font-medium text-slate-700">No apps match “{query}”.</p>
              {requestsOn && (
                <button onClick={() => onRequest(query)} className="mt-2 font-medium hover:underline" style={{ color: branding.accent }}>
                  Ask the school for “{query}”
                </button>
              )}
            </motion.div>
          ) : mode === 'cards' && !phone ? (
            <div className={cn('grid gap-3', device === 'ipad' ? 'grid-cols-2 xl:grid-cols-3' : 'grid-cols-3')}>
              {shown.map((a, i) => (
                <motion.div key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: Math.min(i, 8) * 0.025 }}>
                  <AppCard app={a} accent={branding.accent} state={installs.get(a.id) ?? 'idle'} onInstall={() => install(a.id)} />
                </motion.div>
              ))}
            </div>
          ) : (
            <ul className={cn(device === 'ipad' ? 'grid grid-cols-2 gap-x-6' : '', 'divide-y divide-slate-100', device === 'ipad' && 'divide-y-0')}>
              <AnimatePresence initial={false}>
                {shown.map((a, i) => (
                  <motion.li
                    key={a.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ ...SPRING, delay: Math.min(i, 8) * 0.025 }}
                    className={cn('flex items-center gap-3 py-3', device === 'ipad' && 'border-b border-slate-100')}
                  >
                    <AppLogo name={a.name} size={phone ? 48 : 42} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{a.name}</p>
                      <p className="truncate text-[12px] text-slate-500">{a.description}</p>
                      {!phone && <p className="text-[11px] text-slate-400">{a.publisher} · {a.version} · {a.size}</p>}
                    </div>
                    <InstallButton state={installs.get(a.id) ?? 'idle'} accent={branding.accent} onClick={() => install(a.id)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {requestsOn && (
          <div className={cn('flex gap-3 rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-black/5', phone ? 'flex-col' : 'items-center justify-between')}>
            <div>
              <p className="font-semibold">Can’t find the app you need?</p>
              <p className="text-[12px] text-slate-500">Send a request to the school admin with the details they need to review it.</p>
            </div>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => onRequest('')} className="shrink-0 rounded-lg px-3 py-1.5 font-medium text-white" style={{ background: branding.accent }}>
              Request an app
            </motion.button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Install → progress fill → installed tick. Apple-style pill on every device. */
export function InstallButton({ state, onClick }: { state: InstallState; accent?: string; onClick: () => void }) {
  return (
    <motion.button
      whileTap={state === 'idle' ? { scale: 0.94 } : undefined}
      onClick={state === 'idle' ? onClick : undefined}
      disabled={state !== 'idle'}
      className="relative inline-flex h-7 min-w-[86px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 px-3 text-[12px] font-semibold transition-colors enabled:hover:bg-slate-200"
      style={{ color: state === 'idle' ? '#0f172a' : '#475569' }}
      aria-label={state === 'idle' ? 'Install' : state === 'installing' ? 'Installing' : 'Installed'}
    >
      {state === 'installing' && (
        <motion.span className="absolute inset-y-0 left-0 bg-slate-900/10"  initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.8, ease: 'easeInOut' }} />
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="relative inline-flex items-center gap-1">
          {state === 'idle' && <><Download className="size-3.5" /> Install</>}
          {state === 'installing' && 'Installing…'}
          {state === 'installed' && <><Check className="size-3.5 text-emerald-600" /> Installed</>}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}

/* ───────────── Request an app ───────────── */

const inputCls = 'w-full rounded-lg bg-white px-2.5 py-1.5 text-[13px] outline-none ring-1 ring-black/15 transition-shadow focus:ring-2'

export function RequestView({ config, branding, deviceId, preview, prefillApp, onDone, onView, onAnother, onSent, embedded }: { config: PortalConfig; branding: Branding; deviceId: string; preview: boolean; prefillApp: string; onDone: () => void; onView?: (id: string) => void; onAnother?: () => void; onSent?: (id: string) => void; embedded?: boolean }) {
  const device = useDevice()
  const phone = device === 'phone'
  const { submitRequest, requests } = useStore()
  const form = config.form
  const [appName, setAppName] = useState(() => APP_LIBRARY.find((x) => x.name.toLowerCase() === prefillApp.trim().toLowerCase())?.name ?? '')
  const [answers, setAnswers] = useState<Answers>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState<string | null>(null)
  const [shake, setShake] = useState(0)
  // Hooks stay above the early return for the sent state (they ran after it in the portal app).
  const formId = useId()
  const thumb = !!useThumbSlot()
  const formRef = useRef<HTMLFormElement>(null)

  const catalogNames = config.catalog.filter((a) => a.platforms.includes(PLATFORM[device])).map((a) => a.name)
  const set = (id: string, v: string | boolean) => {
    setAnswers((a) => ({ ...a, [id]: v }))
    if (errors[id]) setErrors((e) => ({ ...e, [id]: '' }))
  }

  const key = appName.trim().toLowerCase()
  const inCatalog = catalogNames.find((n) => n.toLowerCase() === key)
  const mine = requests.filter((r) => r.deviceId === deviceId && r.appName.toLowerCase() === key)
  const alreadyWaiting = key ? mine.find((r) => r.status === 'pending') : undefined
  const alreadyApproved = key ? mine.find((r) => r.status === 'approved') : undefined
  const deniedBefore = key ? mine.find((r) => r.status === 'denied') : undefined
  const blocked = !!(inCatalog || alreadyWaiting)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (blocked) {
      setShake((n) => n + 1)
      formRef.current?.querySelector<HTMLElement>('[data-field="__app"]')?.focus()
      return
    }
    const errs = validateRequest(appName, form.fields, answers)
    setErrors(errs)
    const firstBad = Object.keys(errs)[0]
    if (firstBad) {
      setShake((n) => n + 1)
      formRef.current?.querySelector<HTMLElement>(`[data-field="${firstBad}"]`)?.focus()
      return
    }
    if (preview) return setSubmitted('preview')
    const id = submitRequest({ appName: appName.trim(), inCatalog: catalogNames.includes(appName.trim()), answers, fields: form.fields, deviceId })
    setSubmitted(id)
  }

  if (submitted) {
    const steps = ['Sent', 'In review', 'Decision']
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className={cn('mx-auto flex max-w-sm flex-col items-center text-center', embedded ? 'px-6 py-9' : phone ? 'px-5 py-10' : 'px-8 py-12')}>
        <div className="relative">
          <AppLogo name={appName || 'App'} size={64} />
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: 0.2 }} className="absolute -bottom-1.5 -right-1.5 flex size-7 items-center justify-center rounded-full bg-emerald-500 text-white ring-4 ring-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.35 }} />
            </svg>
          </motion.span>
        </div>
        <p className="mt-4 text-[17px] font-semibold">{submitted === 'preview' ? 'Preview only' : 'Request sent'}</p>
        <p className="mt-0.5 text-slate-500">{submitted === 'preview' ? 'Nothing was sent.' : 'We’ll let you know when it’s reviewed.'}</p>
        {/* Where it is now, at a glance */}
        <div className="mt-6 flex w-full items-start">
          {steps.map((t, i) => (
            <div key={t} className="relative flex flex-1 flex-col items-center gap-1.5">
              {i > 0 && <span className="absolute right-1/2 top-[5px] h-px w-full bg-slate-200">{i === 1 && <motion.span className="block h-px bg-slate-900" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ delay: 0.5, duration: 0.5 }} />}</span>}
              <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: 0.3 + i * 0.15 }} className={cn('relative size-[11px] rounded-full ring-4 ring-white', i === 0 ? 'bg-slate-900' : i === 1 ? 'bg-amber-400' : 'bg-slate-200')} />
              <span className={cn('text-[11px]', i < 2 ? 'font-medium text-slate-700' : 'text-slate-400')}>{t}</span>
            </div>
          ))}
        </div>
        <div className={cn('mt-7 flex w-full gap-2', phone && 'flex-col')}>
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => (submitted !== 'preview' && onSent ? onSent(submitted) : onDone())} className={cn('flex-1 rounded-lg font-medium text-white', phone ? 'h-12 text-[15px]' : 'py-2')} style={{ background: branding.accent }}>
            Done
          </motion.button>
          {onAnother && <button onClick={onAnother} className={cn('flex-1 rounded-lg bg-slate-100 font-medium text-slate-700 hover:bg-slate-200', phone ? 'h-12 text-[15px]' : 'py-2')}>Request another</button>}
        </div>
      </motion.div>
    )
  }

  const missing = Object.values(errors).filter(Boolean).length
  const sendBtn = (cls: string) => (
    <motion.button whileTap={{ scale: 0.97 }} type="submit" form={formId} aria-disabled={blocked} className={cn('font-medium text-white shadow-sm transition-[filter] hover:brightness-110', blocked && 'opacity-50 hover:brightness-100', cls)} style={{ background: branding.accent }}>
      Send request
    </motion.button>
  )

  return (
    <form id={formId} ref={formRef} onSubmit={submit} noValidate className={cn('mx-auto max-w-xl', embedded ? 'p-5' : phone ? 'px-4 py-5' : 'px-8 py-7')}>
      <h2 className={cn('font-bold tracking-tight', embedded ? 'text-[17px]' : phone ? 'text-[24px]' : 'text-[20px]')}>{form.name || 'Request an app'}</h2>
      {form.description && <p className="mt-0.5 line-clamp-1 text-slate-500" title={form.description}>{form.description}</p>}

      <AnimatePresence>
        {missing > 0 && (
          <motion.div key={shake} role="alert" initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-red-800 ring-1 ring-red-200">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{missing === 1 ? '1 required field is empty.' : `${missing} required fields are empty.`} Fill them in to send your request.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn('mt-5 space-y-4', !embedded && cn('rounded-2xl bg-slate-50/80 ring-1 ring-black/5', phone ? 'p-4' : 'p-5'))}>
        <MacField label="App" required error={errors.__app}>
          <AppPicker value={appName} onChange={(v) => { setAppName(v); if (errors.__app) setErrors((x) => ({ ...x, __app: '' })) }} catalog={catalogNames} waiting={requests.filter((r) => r.deviceId === deviceId && r.status === 'pending').map((r) => r.appName)} accent={branding.accent} invalid={!!errors.__app} />
          <AnimatePresence initial={false}>
            {inCatalog ? (
              <EdgeNote key="cat" tone="green" title={`${inCatalog} is already in App Catalog`} body="You don’t need to ask: install it from the catalog." />
            ) : alreadyWaiting ? (
              <EdgeNote key="wait" tone="amber" title="You’ve already asked for this" body={`Sent ${timeAgo(alreadyWaiting.createdAt)} (${alreadyWaiting.id}). It’s waiting for review.`} action={onView && !preview ? { label: 'View request', onClick: () => onView(alreadyWaiting.id) } : undefined} />
            ) : alreadyApproved ? (
              <EdgeNote key="ok" tone="green" title="This was approved before" body="It should appear in App Catalog after your next sync. You can ask again if it hasn’t." />
            ) : deniedBefore ? (
              <EdgeNote key="no" tone="slate" title="This wasn’t approved last time" body={deniedBefore.adminNote ? `School admin: “${deniedBefore.adminNote}” Add more detail if things have changed.` : 'Add more detail if things have changed.'} />
            ) : null}
          </AnimatePresence>
        </MacField>

        {form.fields.map((f) => {
          const err = errors[f.id]
          const common = { 'data-field': f.id, className: cn(inputCls, err && 'ring-red-400') }
          if (f.type === 'checkbox')
            return (
              <div key={f.id}>
                <label className="flex items-start gap-2">
                  <input data-field={f.id} type="checkbox" checked={answers[f.id] === true} onChange={(e) => set(f.id, e.target.checked)} className="mt-0.5 size-4" style={{ accentColor: branding.accent }} />
                  <span>{f.label}{f.required && <span className="text-red-500"> *</span>}</span>
                </label>
                <FieldError msg={err} className="pl-6" />
              </div>
            )
          return (
            <MacField key={f.id} label={f.label} required={f.required} hint={f.helpText} error={err}>
              {f.type === 'textarea' ? (
                <div className="relative">
                  <textarea {...common} rows={3} maxLength={500} placeholder={f.placeholder} value={(answers[f.id] as string) ?? ''} onChange={(e) => set(f.id, e.target.value)} />
                  <span className="pointer-events-none absolute bottom-1.5 right-2 text-[10px] tabular-nums text-slate-400">{((answers[f.id] as string) ?? '').length}/500</span>
                </div>
              ) : f.type === 'select' ? (
                <div className="relative">
                  <select {...common} value={(answers[f.id] as string) ?? ''} onChange={(e) => set(f.id, e.target.value)} className={cn(common.className, 'appearance-none pr-8')}>
                    <option value="">Choose…</option>
                    {f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-2 size-4 text-slate-400" />
                </div>
              ) : (
                <input {...common} type={f.type === 'date' ? 'date' : 'text'} placeholder={f.placeholder} value={(answers[f.id] as string) ?? ''} onChange={(e) => set(f.id, e.target.value)} />
              )}
            </MacField>
          )
        })}
      </div>

      {thumb ? (
        <>
          <p className="mt-3 text-[12px] text-slate-400"><span className="text-red-500">*</span> Required</p>
          <ThumbAction>{sendBtn('h-12 w-full rounded-2xl text-[15px] font-semibold shadow-lg')}</ThumbAction>
        </>
      ) : (
        <div className={cn('mt-5 flex gap-3', phone ? 'flex-col-reverse items-stretch text-center' : 'items-center justify-between')}>
          <p className="text-[12px] text-slate-400"><span className="text-red-500">*</span> Required</p>
          {sendBtn(phone ? 'h-12 rounded-xl text-[15px] font-semibold' : 'rounded-lg px-4 py-1.5')}
        </div>
      )}
    </form>
  )
}

/**
 * Pick the app from the school's app library: a dropdown with search. Apps already in the catalog
 * and apps you're already waiting on are listed but can't be picked, with the reason beside them,
 * so a search never comes up empty for an app the school has. Free-typed names come later.
 */
function AppPicker({ value, onChange, catalog, waiting, accent, invalid }: { value: string; onChange: (v: string) => void; catalog: string[]; waiting: string[]; accent: string; invalid?: boolean }) {
  const phone = useDevice() === 'phone'
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const lower = (x: string) => x.toLowerCase()
  const inCat = new Set(catalog.map(lower))
  const asked = new Set(waiting.map(lower))
  const query = lower(q.trim())
  const matches = APP_LIBRARY.filter((a) => !query || lower(`${a.name} ${a.publisher} ${a.category}`).includes(query))
  const free = matches.filter((a) => !inCat.has(lower(a.name)) && !asked.has(lower(a.name))).sort((a, b) => a.name.localeCompare(b.name))
  const taken = matches.filter((a) => inCat.has(lower(a.name)) || asked.has(lower(a.name))).sort((a, b) => a.name.localeCompare(b.name))
  const picked = APP_LIBRARY.find((a) => a.name === value)

  useEffect(() => {
    if (!open) return
    setHi(0)
    requestAnimationFrame(() => search.current?.focus())
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  useEffect(() => setHi(0), [q])

  const choose = (name: string) => { onChange(name); setOpen(false); setQ('') }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((n) => Math.min(n + 1, free.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((n) => Math.max(n - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (free[hi]) choose(free[hi].name) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        data-field="__app"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn('flex w-full items-center gap-2.5 rounded-lg bg-white px-2.5 text-left outline-none ring-1 transition-shadow focus-visible:ring-2', phone ? 'h-12' : 'h-10', invalid ? 'ring-red-400' : open ? 'ring-2' : 'ring-black/15')}
        style={open && !invalid ? { ['--tw-ring-color' as string]: accent } : undefined}
      >
        {picked ? (
          <>
            <AppLogo name={picked.name} size={phone ? 30 : 26} />
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900">{picked.name}</span></span>
            <span className="hidden truncate text-[12px] text-slate-400 sm:block">{picked.category}</span>
          </>
        ) : (
          <><Search className="size-4 text-slate-400" /><span className="flex-1 text-slate-400">Search the app library</span></>
        )}
        <ChevronDown className={cn('size-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-x-0 top-full z-40 mt-1.5 origin-top overflow-hidden rounded-xl bg-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)] ring-1 ring-black/10"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 px-3">
              <Search className="size-4 text-slate-400" />
              <input ref={search} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Type to search apps" className="h-10 w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400" role="combobox" aria-expanded aria-controls="ssp-app-list" />
            </div>
            <ul id="ssp-app-list" role="listbox" className="max-h-72 overflow-y-auto p-1.5">
              {free.length === 0 && taken.length === 0 && (
                <li className="px-3 py-6 text-center text-[12px] text-slate-500">No apps match “{q.trim()}”.<br />Only apps in the library can be requested.</li>
              )}
              {free.map((a, n) => (
                <li key={a.name} role="option" aria-selected={a.name === value}>
                  <button type="button" onMouseEnter={() => setHi(n)} onClick={() => choose(a.name)} className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left', n === hi && 'bg-slate-100')}>
                    <AppLogo name={a.name} size={28} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900">{a.name}</span><span className="block truncate text-[11px] text-slate-500">{a.category} · {a.publisher}</span></span>
                    {a.name === value && <Check className="size-4 shrink-0" style={{ color: accent }} />}
                  </button>
                </li>
              ))}
              {taken.length > 0 && (
                <>
                  <li className="px-2 pb-1 pt-2.5 text-[11px] font-semibold text-slate-400">Already available to you</li>
                  {taken.map((a) => (
                    <li key={a.name} role="option" aria-disabled="true" aria-selected={false} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 opacity-60">
                      <AppLogo name={a.name} size={28} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-700">{a.name}</span><span className="block truncate text-[11px] text-slate-500">{a.category}</span></span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{inCat.has(lower(a.name)) ? 'In App Catalog' : 'Requested'}</span>
                    </li>
                  ))}
                </>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function FieldError({ msg, className }: { msg?: string; className?: string }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className={cn('mt-1 overflow-hidden text-[12px] text-red-600', className)}>
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

function MacField({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block font-medium text-slate-700">{label}{required && <span className="text-red-500"> *</span>}</label>
      {children}
      {error ? <FieldError msg={error} /> : hint ? <p className="text-[12px] text-slate-400">{hint}</p> : null}
    </div>
  )
}

/* ───────────── My requests ───────────── */

const STATUS_UI: Record<RequestStatus, { label: string; icon: typeof Clock; cls: string }> = {
  pending: { label: 'Waiting for review', icon: Clock, cls: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  approved: { label: 'Approved', icon: Check, cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  denied: { label: 'Not approved', icon: XCircle, cls: 'bg-red-50 text-red-700 ring-red-600/15' },
}

type ReqFilter = 'all' | RequestStatus
const REQ_FILTERS: [ReqFilter, string][] = [['all', 'All'], ['pending', 'Waiting'], ['approved', 'Approved'], ['denied', 'Not approved']]

/** The requests list: its own page, with filters and one calm list. Sending a new one is a separate screen. */
export function MyRequestsView({ deviceId, branding, onNew, onOpen, preview, highlight }: { deviceId: string; branding: Branding; onNew: () => void; onOpen?: (id: string) => void; preview?: boolean; highlight?: string | null }) {
  const device = useDevice()
  const phone = device === 'phone'
  const { requests, devices, withdrawRequest } = useStore()
  const [f, setF] = useState<ReqFilter>('all')
  const mine = requests.filter((r) => r.deviceId === deviceId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const shown = mine.filter((r) => f === 'all' || r.status === f)
  const who = devices.find((d) => d.id === deviceId)?.user ?? 'User'
  const withdraw = (id: string) => { if (!preview) withdrawRequest(id, who) }
  const thumb = !!useThumbSlot()
  const newBtn = (cls: string) => (
    <motion.button whileTap={{ scale: 0.97 }} onClick={onNew} className={cn('inline-flex items-center justify-center gap-1.5 font-medium text-white shadow-sm transition-[filter] hover:brightness-110', cls)} style={{ background: branding.accent }}>
      <MessageSquarePlus className="size-4" /> New request
    </motion.button>
  )
  return (
    <div className={cn('mx-auto max-w-3xl', phone ? 'px-4 pb-4 pt-2' : device === 'ipad' ? 'px-7 py-6' : 'px-8 py-7')}>
      <div className="flex items-center gap-3">
        <h2 className={cn('font-bold tracking-tight', phone ? 'text-[26px]' : 'text-[22px]')}>Requests</h2>
        {!phone && <span className="ml-auto">{newBtn('h-8 rounded-lg px-3')}</span>}
      </div>

      {mine.length > 0 && (
        <div className={cn('mt-4 flex gap-1.5', phone && '-mx-4 overflow-x-auto px-4 [scrollbar-width:none]')}>
          {REQ_FILTERS.map(([k, label]) => {
            const n = k === 'all' ? mine.length : mine.filter((r) => r.status === k).length
            const on = f === k
            return (
              <button key={k} onClick={() => setF(k)} className={cn('relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors', on ? 'text-white' : 'text-slate-600 ring-1 ring-black/10 hover:bg-slate-50')}>
                {on && <motion.span layoutId={`req-filter-${device}`} transition={SPRING} className="absolute inset-0 rounded-full bg-slate-900" />}
                <span className="relative">{label}</span>
                <span className={cn('relative tabular-nums', on ? 'text-white/60' : 'text-slate-400')}>{n}</span>
              </button>
            )
          })}
        </div>
      )}

      {mine.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-slate-50 px-6 py-10 text-center text-slate-500">
          <div className="mb-3 flex justify-center"><RequestArt accent="#94a3b8" /></div>
          <p className="font-medium text-slate-700">No requests yet</p>
          <p className="mt-0.5">Need an app? Ask for it here.</p>
          {!thumb && <div className="mt-4">{newBtn(cn('rounded-lg px-4', phone ? 'h-11 w-full' : 'h-9'))}</div>}
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-slate-50 px-6 py-8 text-center text-slate-500">Nothing here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.08]">
          <AnimatePresence initial={false}>
            {shown.map((r, i) => (
              <RequestRow key={r.id} r={r} i={i} touch={device !== 'mac'} fresh={r.id === highlight} onWithdraw={() => withdraw(r.id)} onOpen={onOpen ? () => onOpen(r.id) : undefined} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      {device !== 'mac' && shown.some((r) => r.status === 'pending') && <p className="mt-3 text-center text-[11px] text-slate-400">Swipe left to withdraw.</p>}
      {thumb && <ThumbAction>{newBtn('h-12 w-full rounded-2xl text-[15px] font-semibold shadow-lg')}</ThumbAction>}
    </div>
  )
}

/** One request row. Touch: swipe left to reveal Withdraw. Mac: a hover Withdraw button that asks once. */
function RequestRow({ r, i, touch, fresh, onWithdraw, onOpen }: { r: AppRequest; i: number; touch: boolean; fresh?: boolean; onWithdraw: () => void; onOpen?: () => void }) {
  const phone = useDevice() === 'phone'
  const s = STATUS_UI[r.status]
  const [confirm, setConfirm] = useState(false)
  const [open, setOpen] = useState(false)
  const canWithdraw = r.status === 'pending'
  const meta = r.adminNote ? `Admin: ${r.adminNote}` : `Sent ${timeAgo(r.createdAt)} · ${r.id}`
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60, height: 0 }} transition={{ ...SPRING, delay: i * 0.03 }} className="relative overflow-hidden">
      {touch && canWithdraw && (
        <button onClick={onWithdraw} className="absolute inset-y-0 right-0 flex w-24 items-center justify-center bg-red-500 text-[13px] font-semibold text-white" tabIndex={open ? 0 : -1}>Withdraw</button>
      )}
      <motion.div
        drag={touch && canWithdraw ? 'x' : false}
        dragConstraints={{ left: -96, right: 0 }}
        dragElastic={0.1}
        animate={{ x: open ? -96 : 0 }}
        onDragEnd={(_, info) => setOpen(info.offset.x < -48)}
        onTap={(e) => { if (open) return setOpen(false); if (!(e.target as HTMLElement).closest('button')) onOpen?.() }}
        role={onOpen ? 'button' : undefined}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={(e) => e.key === 'Enter' && onOpen?.()}
        aria-label={onOpen ? `${r.appName}, ${s.label}. Open details` : undefined}
        style={{ touchAction: 'pan-y' }}
        className={cn('group relative flex items-center gap-3 bg-white px-4 py-3 transition-colors', onOpen && 'cursor-pointer hover:bg-slate-50')}
      >
        {fresh && <motion.span className="pointer-events-none absolute inset-0 bg-amber-100" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 1.6, delay: 0.3 }} />}
        <span className="relative"><AppLogo name={r.appName} size={36} /></span>
        <div className="relative min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{r.appName}</p>
          <p className="truncate text-[12px] text-slate-500" title={meta}>{meta}</p>
        </div>
        {!touch && canWithdraw && (
          <button
            onClick={() => (confirm ? onWithdraw() : setConfirm(true))}
            onMouseLeave={() => setConfirm(false)}
            className={cn('relative rounded-md px-2 py-1 text-[12px] font-medium opacity-0 transition-all focus-visible:opacity-100 group-hover:opacity-100', confirm ? 'bg-red-600 text-white opacity-100' : 'text-red-600 hover:bg-red-50')}
          >
            {confirm ? 'Withdraw?' : 'Withdraw'}
          </button>
        )}
        <span className={cn('relative inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', s.cls)}>
          <s.icon className="size-3" /> {phone && r.status === 'pending' ? 'Waiting' : s.label}
        </span>
        {onOpen && <ChevronRight className="relative size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5" />}
      </motion.div>
    </motion.li>
  )
}

/* ───────────── Bookmarks ───────────── */

/** A tiny picture of the site, the way Files shows a first page: browser bar with the address, a header and a few blocks. */
function SiteThumb({ b, className }: { b: { url: string; icon?: string }; accent?: string; className?: string }) {
  const Icon = bookmarkIcon(b.icon)
  return (
    <div className={cn('relative overflow-hidden bg-slate-100', className)}>
      <div className="absolute inset-x-[10%] bottom-0 top-[14%] overflow-hidden rounded-t-md bg-white shadow-sm ring-1 ring-black/5">
        <div className="flex items-center gap-1 border-b border-slate-100 px-2 py-1.5">
          {[0, 1, 2].map((n) => <span key={n} className="size-1 rounded-full bg-slate-300" />)}
          <span className="ml-1 truncate rounded bg-slate-100 px-1.5 text-[8px] leading-3 text-slate-400">{hostOf(b.url)}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 pt-2"><Icon className="size-3 text-slate-500" /><span className="h-1.5 w-1/3 rounded bg-slate-300" /></div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 px-2.5">
          <span className="h-6 rounded bg-slate-200" />
          <span className="h-6 rounded bg-slate-100" />
          <span className="h-6 rounded bg-slate-100" />
        </div>
        <div className="space-y-1 px-2.5 pt-2">{[85, 70, 60].map((w) => <span key={w} className="block h-1 rounded bg-slate-100" style={{ width: `${w}%` }} />)}</div>
      </div>
    </div>
  )
}

/** Bookmarks, organised like Files: search, section filters, starred sites on top, then a list with columns or a grid of previews. */
export function BookmarksView({ config, branding }: { config: PortalConfig; branding: Branding }) {
  const device = useDevice()
  const phone = device === 'phone'
  const accent = branding.accent
  const all = config.bookmarks
  const groups = Array.from(new Set(all.map((b) => b.group)))
  const [mode, setMode] = useState<'list' | 'grid'>('list')
  const [tab, setTab] = useState<string>('all') // 'all' | 'starred' | a section name
  const [q, setQ] = useState('')
  const [starred, setStarred] = useState<Record<string, boolean>>({ b1: true, b6: true })
  const star = (id: string) => setStarred((s) => ({ ...s, [id]: !s[id] }))
  const query = q.trim().toLowerCase()
  const shown = all.filter((b) => (query ? `${b.name} ${b.description ?? ''} ${b.url}`.toLowerCase().includes(query) : tab === 'all' ? true : tab === 'starred' ? starred[b.id] : b.group === tab))
  const atTop = tab === 'all' && !query
  const pinned = all.filter((b) => starred[b.id])
  const cols = 'grid-cols-[minmax(0,1fr)_170px_110px_32px]'
  const chip = (k: string, label: string) => {
    const on = tab === k && !query
    return <button key={k} onClick={() => { setTab(k); setQ('') }} className={cn('shrink-0 rounded-full px-3 py-1 text-[12px] font-medium ring-1 transition-colors', on ? 'ring-transparent' : 'text-slate-600 ring-black/10 hover:bg-slate-50')} style={on ? { background: '#0f172a', color: '#fff' } : undefined}>{label}</button>
  }
  const StarBtn = ({ id, hover }: { id: string; hover?: boolean }) => (
    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); star(id) }} aria-label={starred[id] ? 'Remove star' : 'Add star'} className={cn('justify-self-center rounded-full p-1 hover:bg-slate-200/60', hover && !starred[id] && !phone && 'opacity-0 group-hover:opacity-100')}>
      <Star className={cn('size-3.5', starred[id] ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} />
    </button>
  )

  return (
    <div className={cn('mx-auto', phone ? 'px-4 pb-6 pt-1' : device === 'ipad' ? 'max-w-5xl px-8 py-6' : 'max-w-5xl px-8 py-7')}>
      {/* Toolbar */}
      <div className={cn('mb-5 flex gap-3', phone ? 'flex-col' : 'items-center')}>
        <h2 className={cn('font-bold tracking-tight text-slate-900', phone ? 'text-[26px]' : 'text-[22px]')}>Bookmarks</h2>
        <label className={cn('flex h-9 items-center gap-2 rounded-full bg-slate-100 px-3.5 text-slate-500', phone ? 'w-full' : 'ml-auto w-72')}>
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bookmarks" className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400" />
        </label>
      </div>
      <div className="mb-5 flex items-center gap-2">
        <div className={cn('flex gap-1.5', phone && '-mx-4 overflow-x-auto px-4')}>
          {chip('all', 'All')}
          {chip('starred', 'Starred')}
          {groups.map((g) => chip(g, g))}
        </div>
        {!phone && (
          <div className="ml-auto flex rounded-full bg-slate-100 p-0.5">
            {([['list', List], ['grid', LayoutGrid]] as const).map(([k, I]) => (
              <button key={k} onClick={() => setMode(k)} aria-label={`${k} view`} aria-pressed={mode === k} className={cn('rounded-full px-2.5 py-1', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}><I className="size-4" /></button>
            ))}
          </div>
        )}
      </div>

      {all.length === 0 ? (
        <div className="rounded-2xl bg-slate-50 px-6 py-10 text-center text-slate-500"><div className="mb-3 flex justify-center"><LinksArt accent={accent} /></div>No bookmarks have been added yet.</div>
      ) : (
        <>
          {atTop && pinned.length > 0 && (
            <section className="mb-7">
              <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">Starred</h3>
              <div className={cn('grid gap-3', phone ? '-mx-4 flex snap-x overflow-x-auto px-4' : device === 'ipad' ? 'grid-cols-3' : 'grid-cols-4')}>
                {pinned.slice(0, 4).map((b) => (
                  <a key={b.id} href={b.url} target="_blank" rel="noreferrer" className={cn('group overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07] transition-shadow hover:shadow-md', phone && 'w-[58%] shrink-0 snap-start')}>
                    <SiteThumb b={b} accent={accent} className="h-28" />
                    <div className="flex items-center gap-2 p-3">
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900">{b.name}</span><span className="block truncate text-[11px] text-slate-500">{hostOf(b.url)}</span></span>
                      <ArrowUpRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {(query || tab !== 'all') ? (
            <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">{query ? `Results for “${q.trim()}”` : tab === 'starred' ? 'Starred' : tab}</h3>
          ) : (
            <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">All bookmarks</h3>
          )}

          {shown.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 px-6 py-12 text-center text-slate-500">
              {tab === 'starred' && !query ? <Star className="mx-auto mb-2 size-7 text-slate-300" /> : <Bookmark className="mx-auto mb-2 size-7 text-slate-300" />}
              {query ? 'No bookmarks match your search.' : tab === 'starred' ? 'Star the sites you use most to keep them on top.' : 'Nothing in this section yet.'}
            </div>
          ) : mode === 'grid' && !phone ? (
            <div className={cn('grid gap-3', device === 'ipad' ? 'grid-cols-3' : 'grid-cols-4')}>
              {shown.map((b) => {
                const Icon = bookmarkIcon(b.icon)
                return (
                  <a key={b.id} href={b.url} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07] transition-shadow hover:shadow-md">
                    <div className="flex items-center gap-2 px-3 pt-3"><Icon className="size-4 shrink-0 text-slate-500" /><span className="min-w-0 flex-1 truncate font-medium text-slate-900">{b.name}</span><StarBtn id={b.id} hover /></div>
                    <SiteThumb b={b} accent={accent} className="mx-3 mt-2.5 h-28 rounded-lg" />
                    <p className="truncate px-3 py-2.5 text-[11px] text-slate-500">{b.group} · {hostOf(b.url)}</p>
                  </a>
                )
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl ring-1 ring-black/[0.07]">
              {!phone && (
                <div className={cn('grid gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] font-medium text-slate-500', cols)}>
                  <span>Name</span><span>Address</span><span>Section</span><span />
                </div>
              )}
              <ul className="divide-y divide-slate-100">
                {shown.map((b) => {
                  const Icon = bookmarkIcon(b.icon)
                  return (
                    <li key={b.id}>
                      <a href={b.url} target="_blank" rel="noreferrer" className={cn('group items-center gap-3 px-4 hover:bg-slate-50', phone ? 'flex py-3' : cn('grid py-2.5', cols))}>
                        <span className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon className="size-4" /></span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-slate-900">{b.name}</span>
                            <span className="block truncate text-[11px] text-slate-500">{phone ? hostOf(b.url) : b.description}</span>
                          </span>
                        </span>
                        {!phone && <><span className="truncate text-[12px] text-slate-600">{hostOf(b.url)}</span><span className="truncate text-[12px] text-slate-600">{b.group}</span></>}
                        <StarBtn id={b.id} hover />
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ───────────── Requests: one flow (my requests + new request) ───────────── */

/**
 * Requests is one page: the request form beside the list of your requests (stacked on iPhone).
 * Only a request's detail opens on its own, with a way back.
 */
type HubScreen = { k: 'list'; fresh?: string } | { k: 'new'; app: string; n: number } | { k: 'detail'; id: string }

/** Requests: a list page, a separate New request page, and a detail page. Arriving with an app (or from the admin's form preview) opens New request. */
export function RequestsHub({ config, branding, deviceId, preview, prefillApp, onPrefillUsed, startInForm }: { config: PortalConfig; branding: Branding; deviceId: string; preview: boolean; prefillApp: string; onPrefillUsed?: () => void; startInForm?: boolean }) {
  const phone = useDevice() === 'phone'
  const [screen, setScreen] = useState<HubScreen>(() => (startInForm ? { k: 'new', app: prefillApp, n: 0 } : { k: 'list' }))
  const go = (sc: HubScreen) => { setScreen(sc); onPrefillUsed?.() }
  const newForm = (app = '') => go({ k: 'new', app, n: Date.now() })
  const key = screen.k === 'detail' ? screen.id : screen.k === 'new' ? `new-${screen.n}` : 'list'
  // On the phone the nav bar's Back steps out of the form or detail, so no second back link
  const shellBack = usePhoneBack(screen.k === 'list' ? null : { label: 'Requests', go: () => go({ k: 'list' }) })

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={key} initial={{ opacity: 0, x: screen.k === 'list' ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
        {screen.k === 'detail' ? (
          <>
            {!shellBack && <BackLink color={branding.accent} onClick={() => go({ k: 'list' })} />}
            <UserRequestDetail id={screen.id} config={config} branding={branding} preview={preview} onRequestAgain={(app) => newForm(app)} onGone={() => go({ k: 'list' })} />
          </>
        ) : screen.k === 'new' ? (
          <div className={cn('mx-auto max-w-lg', phone ? 'px-4 pb-6' : 'pb-10')}>
            <div className={cn(phone ? 'pt-4' : 'pt-6', shellBack && 'hidden')}>
              <button type="button" onClick={() => go({ k: 'list' })} className="inline-flex items-center gap-0.5 text-[13px] font-medium text-slate-600 hover:text-slate-900">
                <ChevronRight className="size-4 rotate-180" /> Requests
              </button>
            </div>
            <div className={cn(shellBack ? 'mt-1' : 'mt-3', 'rounded-2xl bg-white ring-1 ring-black/[0.08]', !phone && 'shadow-[0_12px_32px_-16px_rgba(15,23,42,0.2)]')}>
              <RequestView
                embedded
                config={config}
                branding={branding}
                deviceId={deviceId}
                preview={preview}
                prefillApp={screen.app}
                onDone={() => go({ k: 'list' })}
                onSent={(id) => go({ k: 'list', fresh: id })}
                onView={(id) => go({ k: 'detail', id })}
                onAnother={() => newForm()}
              />
            </div>
          </div>
        ) : (
          <MyRequestsView deviceId={deviceId} branding={branding} preview={preview} highlight={screen.fresh} onNew={() => newForm()} onOpen={(id) => go({ k: 'detail', id })} />
        )}
      </motion.div>
    </AnimatePresence>
  )
}

/** One request from the requester's side: where it is, what they said, what the school said, and what to do next. */
function UserRequestDetail({ id, config, branding, preview, onRequestAgain, onGone }: { id: string; config: PortalConfig; branding: Branding; preview: boolean; onRequestAgain: (app: string) => void; onGone: () => void }) {
  const phone = useDevice() === 'phone'
  const { requests, devices, withdrawRequest } = useStore()
  const r = requests.find((x) => x.id === id)
  const [confirm, setConfirm] = useState(false)
  const [, bump] = useState(0) // re-render when the shared install state changes
  if (!r)
    return (
      <div className="px-8 py-12 text-center text-slate-500">
        <p className="font-medium text-slate-700">This request was withdrawn.</p>
        <button onClick={onGone} className="mt-2 font-medium" style={{ color: branding.accent }}>Back to my requests</button>
      </div>
    )
  const s = STATUS_UI[r.status]
  const app = config.catalog.find((a) => a.name.toLowerCase() === r.appName.toLowerCase())
  const requester = devices.find((d) => d.id === r.deviceId)
  const who = requester?.user ?? 'User'
  const steps = [
    { t: 'Sent', sub: timeAgo(r.createdAt), state: 'done' },
    { t: 'In review', sub: r.status === 'pending' ? 'With your school admin' : 'Reviewed', state: r.status === 'pending' ? 'now' : 'done' },
    { t: r.status === 'approved' ? 'Approved' : r.status === 'denied' ? 'Not approved' : 'Decision', sub: r.decidedAt ? timeAgo(r.decidedAt) : 'Usually within two school days', state: r.status === 'pending' ? 'todo' : r.status },
  ] as const

  return (
    <div className={cn('mx-auto max-w-xl space-y-4', phone ? 'px-4 pb-6 pt-3' : 'px-8 pb-8 pt-4')}>
      <div className="flex items-center gap-4">
        <AppLogo name={r.appName} size={phone ? 60 : 64} />
        <div className="min-w-0 flex-1">
          <h2 className={cn('truncate font-bold tracking-tight', phone ? 'text-[22px]' : 'text-[20px]')}>{r.appName}</h2>
          <span className={cn('mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', s.cls)}><s.icon className="size-3" /> {s.label}</span>
        </div>
      </div>

      {/* Where it is */}
      <ol className="rounded-2xl bg-slate-50 p-4 ring-1 ring-black/5">
        {steps.map((st, i) => (
          <li key={st.t} className="relative flex gap-3 pb-4 last:pb-0">
            {i < steps.length - 1 && <span className="absolute left-[9px] top-5 h-full w-0.5 bg-slate-200" />}
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: i * 0.1 }}
              className={cn('relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full text-white', st.state === 'todo' && 'bg-white ring-2 ring-slate-300', st.state === 'denied' && 'bg-red-500', st.state === 'approved' && 'bg-emerald-500')}
              style={st.state === 'done' || st.state === 'now' ? { background: branding.accent } : undefined}>
              {st.state === 'denied' ? <XCircle className="size-3" /> : st.state === 'todo' ? null : st.state === 'now' ? <motion.span className="size-1.5 rounded-full bg-white" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.4, repeat: Infinity }} /> : <Check className="size-3" />}
            </motion.span>
            <span><span className={cn('block font-medium', st.state === 'todo' ? 'text-slate-400' : 'text-slate-800')}>{st.t}</span><span className="block text-[12px] text-slate-500">{st.sub}</span></span>
          </li>
        ))}
      </ol>

      {/* What the school said + what to do next */}
      {r.status === 'approved' && (
        <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
          <p className="font-semibold text-emerald-900">Good news: {r.appName} is approved</p>
          {r.adminNote && <p className="mt-1 text-[13px] text-emerald-900/80">School admin: “{r.adminNote}”</p>}
          <p className="mt-2 text-[12px] text-emerald-900/70">{app ? 'It’s in App Catalog. Install it now or any time.' : 'Your school is adding it. It appears in App Catalog after your device’s next sync.'}</p>
          {app && (
            <div className="mt-3"><InstallButton state={installs.get(app.id) ?? 'idle'} accent={branding.accent} onClick={() => { installs.set(app.id, 'installing'); bump((n) => n + 1); setTimeout(() => { installs.set(app.id, 'installed'); bump((n) => n + 1) }, 1800) }} /></div>
          )}
        </div>
      )}
      {r.status === 'denied' && (
        <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-200">
          <p className="font-semibold text-red-900">Not approved this time</p>
          <p className="mt-1 text-[13px] text-red-900/80">School admin: “{r.adminNote || 'No reason given.'}”</p>
          <button onClick={() => onRequestAgain(r.appName)} className="mt-3 rounded-lg bg-white px-3 py-1.5 text-[13px] font-medium text-red-800 ring-1 ring-red-200 hover:bg-red-100">Request again with more detail</button>
        </div>
      )}

      {/* What they sent */}
      <div className="rounded-2xl ring-1 ring-black/[0.08]">
        <p className="border-b border-slate-100 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-wide text-slate-400">Your answers</p>
        <dl className="divide-y divide-slate-100">
          {r.fieldsSnapshot.filter((f) => !f.audience || f.audience.includes(requester?.audience ?? 'student')).map((f) => {
            const v = r.answers[f.id]
            return (
              <div key={f.id} className="px-4 py-2.5">
                <dt className="text-[12px] text-slate-500">{f.label}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">{f.type === 'checkbox' ? (v ? 'Yes' : 'No') : v ? String(v) : <span className="text-slate-400">Not answered</span>}</dd>
              </div>
            )
          })}
        </dl>
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">Reference {r.id}</p>
      </div>

      {r.status === 'pending' && (
        <div className={cn(phone && 'sticky bottom-3')}>
          {!confirm ? (
            <button onClick={() => setConfirm(true)} className={cn('w-full rounded-xl font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50', phone ? 'h-12 bg-white text-[15px] shadow-lg' : 'py-2')}>Withdraw request</button>
          ) : (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-lg ring-1 ring-red-200">
              <span className="flex-1 px-2 text-[13px] text-slate-700">Withdraw it? The school admin won’t see it.</span>
              <button onClick={() => setConfirm(false)} className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100">Keep</button>
              <button onClick={() => { if (!preview) withdrawRequest(r.id, who); onGone() }} className="rounded-lg bg-red-600 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-red-700">Withdraw</button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  )
}

function BackLink({ color, onClick }: { color: string; onClick: () => void }) {
  const phone = useDevice() === 'phone'
  return (
    <div className={cn('mx-auto max-w-xl', phone ? 'px-4 pt-4' : 'px-8 pt-6')}>
      <button type="button" onClick={onClick} data-color={color} className="inline-flex items-center gap-0.5 text-[13px] font-medium text-slate-600 hover:text-slate-900">
        <ChevronRight className="size-4 rotate-180" /> Requests
      </button>
    </div>
  )
}

function MiniToggle({ mode, onChange }: { mode: 'list' | 'cards'; onChange: (m: 'list' | 'cards') => void }) {
  return (
    <div className="flex shrink-0 rounded-lg bg-slate-100 p-0.5" role="radiogroup" aria-label="View">
      {([['list', List], ['cards', LayoutGrid]] as const).map(([k, I]) => (
        <button key={k} type="button" role="radio" aria-checked={mode === k} aria-label={`${k} view`} onClick={() => onChange(k)} className={cn('flex size-7 items-center justify-center rounded-md transition-colors', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          <I className="size-3.5" />
        </button>
      ))}
    </div>
  )
}

function EdgeNote({ tone, title, body, action }: { tone: 'green' | 'amber' | 'slate'; title: string; body: string; action?: { label: string; onClick: () => void } }) {
  const t = { green: 'bg-emerald-50 text-emerald-900 ring-emerald-200', amber: 'bg-amber-50 text-amber-900 ring-amber-200', slate: 'bg-slate-100 text-slate-700 ring-slate-200' }[tone]
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className={cn('mt-1 flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] ring-1', t)}>
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">{title}</p>
          <p className="opacity-80">{body}</p>
        </div>
        {action && <button type="button" onClick={action.onClick} className="shrink-0 font-semibold underline-offset-2 hover:underline">{action.label}</button>}
      </div>
    </motion.div>
  )
}

/* ───────────── Home ───────────── */

type Go = 'catalog' | 'requests' | 'bookmarks' | 'notifications' | 'chat' | 'files' | 'cast' | 'device'


/** Tinted icon square, as in the native app: the tone on a 12% wash of itself. */
function ToneIcon({ icon: I, tone, size = 36 }: { icon: LucideIcon; tone: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: size, height: size, borderRadius: size * 0.28, background: soft(tone), color: tone }}>
      <I style={{ width: size * 0.46, height: size * 0.46 }} />
    </span>
  )
}

/** Small caps section label, as in the native app. */
function HomeHead({ title, onMore }: { title: string; onMore?: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between px-1">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">{title}</h3>
      {onMore && <button onClick={onMore} className="inline-flex items-center gap-0.5 text-[12px] font-medium text-slate-500 hover:text-slate-900">See all<ChevronRight className="size-3.5" /></button>}
    </div>
  )
}

/**
 * Home, laid out like the native app's dashboard: the device's status first (enrolled banner and
 * device info), then quick access to each section, quick actions (what needs you, then shortcuts),
 * and the things people reopen most.
 */
export function HomeView({ config, branding, deviceId, onGo, onSync }: { config: PortalConfig; branding: Branding; deviceId: string; onGo: (v: Go) => void; onSync?: () => void }) {
  const device = useDevice()
  const phone = device === 'phone'
  const ipad = device === 'ipad'
  const { requests, devices } = useStore()
  const ib = useInbox()
  const me = devices.find((d) => d.id === deviceId)
  const who: Audience = me?.audience ?? 'student'
  const first = me?.user.split(' ')[0] ?? 'there'
  const S = config.sections
  const accent = branding.accent
  const mine = requests.filter((r) => r.deviceId === deviceId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const notices = S.notifications ? noticesFor(ib, who) : []
  const unreadN = notices.filter((n) => !n.read)
  const threads = S.chat ? threadsFor(ib, who) : []
  const unreadT = threads.filter((t) => t.unread > 0)
  const recent = mine.find((r) => r.status !== 'pending' && r.decidedAt && Date.now() - Date.parse(r.decidedAt) < 3 * 864e5)
  const h = new Date().getHours()
  const hello = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const [syncing, setSyncing] = useState(false)
  const sync = () => { if (!onSync || syncing) return; setSyncing(true); setTimeout(() => { onSync(); setSyncing(false) }, 900) }

  // Needs your attention: only things to act on. Getting around is the nav's job, so no shortcuts here.
  type Act = { key: string; icon: LucideIcon; tone: string; title: string; body: string; go: Go; action?: string; urgent?: boolean }
  const acts: Act[] = []
  if (S.cast && ib.cast.status === 'live') acts.push({ key: 'cast', icon: Cast, tone: SECTION_TONE.cast, title: 'Screen share is live', body: `${ib.cast.admin} can see your screen.`, action: 'Open', go: 'cast', urgent: true })
  else if (S.cast && ib.cast.status === 'available') acts.push({ key: 'cast', icon: Cast, tone: SECTION_TONE.cast, title: `${ib.cast.admin.split(' (')[0]} is ready to help`, body: 'A screen share session is waiting.', action: 'Join', go: 'cast' })
  if (unreadT[0]) acts.push({ key: 'chat', icon: MessagesSquare, tone: SECTION_TONE.chat, title: `New message from ${unreadT[0].name}`, body: unreadT[0].messages[unreadT[0].messages.length - 1]?.text ?? '', action: 'Reply', go: 'chat' })
  const alert = unreadN.find((n) => n.kind === 'alert')
  if (alert) acts.push({ key: 'alert', icon: AlertTriangle, tone: SECTION_TONE.notifications, title: alert.title, body: alert.from, action: 'Read', go: 'notifications' })
  if (S.requests && recent) acts.push(recent.status === 'approved'
    ? { key: 'req', icon: CheckCircle2, tone: SECTION_TONE.requests, title: `${recent.appName} was approved`, body: 'It’s in Apps now.', action: 'Get it', go: 'catalog' }
    : { key: 'req', icon: XCircle, tone: SECTION_TONE.requests, title: `${recent.appName} wasn’t approved`, body: 'See the admin’s note.', action: 'View', go: 'requests' })
  const card = 'rounded-2xl bg-white ring-1 ring-black/[0.07]'
  const fade = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.04 * i } })
  const DevIcon = device === 'mac' ? Laptop : device === 'ipad' ? Tablet : Smartphone
  const info: { icon: LucideIcon; tone: string; label: string; value: string; good?: boolean }[] = me
    ? [
        { icon: DevIcon, tone: SECTION_TONE.catalog, label: 'Device', value: me.name },
        { icon: me.online ? Wifi : WifiOff, tone: SECTION_TONE.device, label: 'Network', value: me.online ? 'Connected' : 'Offline', good: me.online },
        { icon: ShieldCheck, tone: SECTION_TONE.catalog, label: 'Enrollment', value: 'Active', good: true },
        { icon: Cpu, tone: SECTION_TONE.device, label: 'Software', value: `${me.platform} ${me.osVersion}` },
      ]
    : []

  return (
    <div className={cn('mx-auto', phone ? 'px-4 pb-10 pt-1' : ipad ? 'max-w-5xl px-8 pb-16 pt-5' : 'max-w-5xl px-8 pb-16 pt-7')}>
      <motion.div {...fade(0)}>
        <p className="text-[12px] text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h2 className={cn('font-bold tracking-tight', phone ? 'text-[28px] leading-tight' : ipad ? 'text-[28px]' : 'text-[24px]')}>{hello}, {first}</h2>
      </motion.div>

      {/* Status: one card. A slim brand band says the device is managed and synced; the device facts get the full width under it. */}
      <motion.section {...fade(1)} className={cn(card, 'mt-5 overflow-hidden')}>
        {phone ? (
          /* Phone: one row for status (sync is an icon button), then the facts as a settings-style list */
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3" style={{ background: soft(accent, 7) }}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.04]" style={{ color: accent }}><ShieldCheck className="size-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-tight text-slate-900">Device enrolled</span>
                <span className="block truncate text-[12px] text-slate-500">{syncing ? 'Syncing…' : me ? `Synced ${timeAgo(me.lastSync)}` : 'Not synced'}</span>
              </span>
              {onSync && (
                <button onClick={sync} disabled={syncing} aria-label="Sync now" title="Sync now" className="flex size-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-60" style={{ background: accent }}>
                  <RefreshCw className={cn('size-4', syncing && 'animate-spin')} />
                </button>
              )}
            </div>
            {info.length > 0 && (
              <dl className="divide-y divide-slate-100 px-4">
                {info.map((r) => (
                  <div key={r.label} className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="shrink-0 text-slate-500">{r.label}</dt>
                    <dd className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-900">{r.good && <span className="size-1.5 shrink-0 rounded-full" style={{ background: accent }} />}<span className="truncate" title={r.value}>{r.value}</span></dd>
                  </div>
                ))}
              </dl>
            )}
            <button onClick={() => onGo('device')} className="flex w-full items-center justify-between border-t border-slate-100 px-4 py-2.5 text-[13px] font-medium" style={{ color: accent }}>Device details<ChevronRight className="size-4" /></button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5" style={{ background: soft(accent, 7) }}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.04]" style={{ color: accent }}><ShieldCheck className="size-[18px]" /></span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-tight text-slate-900">Device enrolled</span>
                  <span className="block truncate text-[12px] text-slate-500">Managed by your organization</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
                  <RefreshCw className={cn('size-3', syncing && 'animate-spin')} /> {syncing ? 'Syncing…' : me ? `Synced ${timeAgo(me.lastSync)}` : 'Not synced'}
                </span>
                {onSync && <button onClick={sync} disabled={syncing} className="rounded-lg px-2.5 py-1 text-[12px] font-semibold text-white hover:brightness-110 disabled:opacity-60" style={{ background: accent }}>Sync now</button>}
              </div>
            </div>
            {info.length > 0 && (
              <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_auto] divide-x divide-slate-100">
                {info.map((r) => (
                  <div key={r.label} className="flex min-w-0 items-center gap-3 px-4 py-3.5">
                    <ToneIcon icon={r.icon} tone={r.tone} size={32} />
                    <span className="min-w-0">
                      <span className="block text-[11px] text-slate-500">{r.label}</span>
                      <span className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-900">{r.good && <span className="size-1.5 shrink-0 rounded-full" style={{ background: accent }} />}<span className="truncate" title={r.value}>{r.value}</span></span>
                    </span>
                  </div>
                ))}
                <button onClick={() => onGo('device')} className="flex items-center gap-0.5 px-4 text-[12px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900">Details<ChevronRight className="size-3.5" /></button>
              </div>
            )}
          </>
        )}
      </motion.section>

      {/* Needs your attention */}
      <motion.section {...fade(2)} className="mt-7">
        <HomeHead title="Needs your attention" />
        {acts.length === 0 ? (
          <div className={cn(card, 'flex items-center gap-3 px-4 py-3.5 text-slate-500')}>
            <ToneIcon icon={CheckCircle2} tone={accent} size={32} /> You’re all caught up.
          </div>
        ) : (
          <div className={cn(card, 'divide-y divide-slate-100 overflow-hidden', !phone && acts.length > 1 && 'grid grid-cols-2 divide-y-0 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-slate-100 [&>*:nth-child(even)]:border-l [&>*:nth-child(even)]:border-slate-100')}>
            {acts.map((u) => (
              <button key={u.key} onClick={() => onGo(u.go)} className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <ToneIcon icon={u.icon} tone={accent} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900">{u.title}</span>
                  <span className="block truncate text-[12px] text-slate-500">{u.body}</span>
                </span>
                <span className={cn('shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold', u.urgent && 'text-white')} style={u.urgent ? { background: accent } : { background: '#f1f5f9', color: '#0f172a' }}>{u.action}</span>
              </button>
            ))}
          </div>
        )}
      </motion.section>

    </div>
  )
}

/**
 * App card for grids. Left-aligned like the App Store: logo and Install share the top row,
 * then name, a two-line description, and quiet facts at the foot so cards line up in a row.
 */
function AppCard({ app, accent, state, onInstall, compact }: { app: CatalogApp; accent: string; state: InstallState; onInstall: () => void; compact?: boolean }) {
  return (
    <div className="group flex h-full flex-col rounded-2xl bg-white p-4 text-left ring-1 ring-black/[0.07] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.25)]">
      <div className="flex items-start justify-between gap-3">
        <AppLogo name={app.name} size={compact ? 44 : 52} />
        <InstallButton state={state} accent={accent} onClick={onInstall} />
      </div>
      <p className="mt-3 truncate text-[14px] font-semibold text-slate-900">{app.name}</p>
      <p className="truncate text-[12px] text-slate-500">{app.publisher}</p>
      {!compact && <p className="mt-2 line-clamp-2 min-h-[2.6em] text-[12px] leading-[1.3] text-slate-600">{app.description}</p>}
      <div className="mt-auto flex items-center gap-1.5 pt-3 text-[11px] text-slate-400">
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">{app.category}</span>
        {!compact && <span className="truncate">v{app.version}{app.size && app.size !== '—' ? ` · ${app.size}` : ''}</span>}
      </div>
    </div>
  )
}
