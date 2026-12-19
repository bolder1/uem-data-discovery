import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft, ArrowRight, Briefcase, Calculator, Check, ChevronLeft, ChevronRight, Code2, Download, Globe, GraduationCap, Languages,
  LayoutList, Palette, Presentation, RefreshCw, Search, Shapes, ShieldCheck, Trash2, Video, type LucideIcon,
  Atom, Award, BookA, BookOpen, Bookmark, Braces, Brush, Camera, ClipboardCheck, ClipboardList, Cpu, FileText, FlaskConical, GitBranch,
  Image, Lightbulb, Lock, Mail, Mic, MessageCircle, MonitorPlay, Music, PenLine, Ruler, Sheet, Sigma, Terminal, Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Branding, CatalogApp, Platform, ViewConfig as PortalConfig } from '@/proposed/portal/lib/types'
import { AppLogo } from '@/proposed/portal/components/AppLogo'
import { SearchArt } from '@/proposed/portal/components/Illustrations'
import { SPRING, useDevice , useThumbSlot } from './device'
import { ThumbAction } from './thumb-action'
import { HeroShader } from './hero-shader'
import { soft } from './tones'
import { InstallButton, seedInstalls, useInstall } from './portal-views'

const PLATFORM: Record<string, Platform> = { mac: 'macOS', ipad: 'iPadOS', phone: 'iOS' }
const PLATFORM_LABEL: Record<Platform, string> = { macOS: 'Mac', iPadOS: 'iPad', iOS: 'iPhone' }

const CATEGORY: Record<string, { icon: LucideIcon; tone: string; blurb: string; pitch: string; art?: LucideIcon[] }> = {
  Learning: { icon: GraduationCap, tone: '#16a34a', blurb: 'Classes and homework', pitch: 'All your classes in one place' , art: [BookOpen, PenLine, ClipboardCheck, Lightbulb] },
  Productivity: { icon: Briefcase, tone: '#2563eb', blurb: 'Documents and slides', pitch: 'Write, present and share' , art: [FileText, Sheet, Presentation, Mail] },
  Communication: { icon: Video, tone: '#0891b2', blurb: 'Lessons online', pitch: 'Join lessons from anywhere' , art: [Video, Mic, Users, MessageCircle] },
  'Maths & Science': { icon: Calculator, tone: '#7c3aed', blurb: 'Graphs and experiments', pitch: 'See the maths come alive' , art: [Sigma, FlaskConical, Atom, Ruler] },
  Coding: { icon: Code2, tone: '#ea580c', blurb: 'Learn to build', pitch: 'Build your first app' , art: [Braces, Terminal, Cpu, GitBranch] },
  'Music & Arts': { icon: Palette, tone: '#db2777', blurb: 'Make and create', pitch: 'Make something brilliant' , art: [Music, Brush, Camera, Image] },
  Languages: { icon: Languages, tone: '#ca8a04', blurb: 'Practise every day', pitch: 'Five minutes a day goes a long way' , art: [BookA, MessageCircle, Mic, Globe] },
  'Teaching tools': { icon: Presentation, tone: '#0f766e', blurb: 'Run your classroom', pitch: 'Guide every screen in your class' , art: [Users, ClipboardList, MonitorPlay, Award] },
  Browsers: { icon: Globe, tone: '#475569', blurb: 'Get on the web', pitch: 'The web, safely managed' , art: [Globe, Lock, Bookmark, Search] },
}
const cat = (c: string) => CATEGORY[c] ?? { icon: Shapes, tone: '#64748b', blurb: 'More apps', pitch: 'Picked for you', art: [Lightbulb, Bookmark, Award, Shapes] }

/** Whether Manage apps is open, so the floating Request button can step aside there. */
let managing = false
const manageListeners = new Set<() => void>()
const setManaging = (v: boolean) => { if (managing !== v) { managing = v; manageListeners.forEach((f) => f()) } }
export function useManaging() {
  return useSyncExternalStore((f) => { manageListeners.add(f); return () => { manageListeners.delete(f) } }, () => managing)
}

type Screen = { k: 'home' } | { k: 'app'; id: string } | { k: 'cat'; name: string } | { k: 'manage' }

/**
 * The App Catalog as an app store: hero carousel, shelves with different layouts, categories,
 * app pages, and a prominent way to ask for an app that isn't here.
 */
export function StoreView({ config, branding, query, onQuery, requestsOn, onRequest }: { config: PortalConfig; branding: Branding; query: string; onQuery?: (q: string) => void; requestsOn: boolean; onRequest: (name: string) => void }) {
  const device = useDevice()
  const phone = device === 'phone'
  const [screen, setScreen] = useState<Screen>({ k: 'home' })
  const top = useRef<HTMLDivElement>(null)
  const apps = config.catalog.filter((a) => a.platforms.includes(PLATFORM[device]))
  seedInstalls(apps)
  const q = query.trim().toLowerCase()
  const go = (s: Screen) => { setScreen(s); top.current?.scrollIntoView({ block: 'start' }) }
  const open = (id: string) => go({ k: 'app', id })

  useEffect(() => { setManaging(screen.k === 'manage'); return () => setManaging(false) }, [screen.k])

  // Typing a search always brings you back to the results.
  useEffect(() => { if (q) setScreen({ k: 'home' }) }, [q])

  const pad = phone ? 'px-4' : device === 'ipad' ? 'px-7' : 'px-8'
  const app = screen.k === 'app' ? apps.find((a) => a.id === screen.id) : undefined

  return (
    <div ref={top} className="scroll-mt-0">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={screen.k === 'home' || screen.k === 'manage' ? screen.k : screen.k === 'app' ? `a-${screen.id}` : `c-${screen.name}`} initial={{ opacity: 0, x: screen.k === 'home' ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {screen.k === 'manage' ? (
            <ManageApps apps={apps} branding={branding} onBack={() => go({ k: 'home' })} onOpen={open} pad={pad} />
          ) : screen.k === 'app' && app ? (
            <AppDetail app={app} apps={apps} branding={branding} onBack={() => go({ k: 'home' })} onOpen={open} pad={pad} />
          ) : screen.k === 'cat' ? (
            <div className={cn(pad, 'py-5')}>
              <BackTo label="Apps" color={branding.accent} onClick={() => go({ k: 'home' })} />
              <CategoryHeader name={screen.name} count={apps.filter((a) => a.category === screen.name).length} />
              <AppList apps={apps.filter((a) => a.category === screen.name)} accent={branding.accent} onOpen={open} />
            </div>
          ) : (
            <StoreHome apps={apps} branding={branding} query={query} q={q} onQuery={onQuery} requestsOn={requestsOn} onRequest={onRequest} onOpen={open} onManage={() => go({ k: 'manage' })} pad={pad} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ───────────── Store front ───────────── */

function StoreHome({ apps, branding, query, q, onQuery, requestsOn, onRequest, onOpen, onManage, pad }: { apps: CatalogApp[]; branding: Branding; query: string; q: string; onQuery?: (q: string) => void; requestsOn: boolean; onRequest: (name: string) => void; onOpen: (id: string) => void; onManage: () => void; pad: string }) {
  const device = useDevice()
  const phone = device === 'phone'
  const accent = branding.accent
  const featured = apps.filter((a) => a.featured)
  const heroApps = (featured.length ? featured : apps).slice(0, 4)
  const [cat, setCat] = useState<string | null>(null)
  const shown = apps.filter((a) => !cat || a.category === cat).sort((a, b) => a.name.localeCompare(b.name))
  const categories = Array.from(new Set(apps.map((a) => a.category))).sort()
  const results = q ? apps.filter((a) => `${a.name} ${a.publisher} ${a.category} ${a.description}`.toLowerCase().includes(q)) : []

  return (
    <div className={cn('space-y-8', phone ? 'pb-4 pt-1' : 'py-6')}>
      {/* Title row with the store's main action */}
      <div className={cn(pad, 'flex items-end justify-between gap-3')}>
        <div className="min-w-0">
          <h2 className={cn('font-bold tracking-tight', phone ? 'text-[28px] leading-tight' : 'text-[24px]')}>{q ? 'Search' : 'Discover'}</h2>
          {!phone && <p className="text-slate-500">{branding.subheading}</p>}
        </div>
        {!q && <ManageButton apps={apps} onClick={onManage} compact={phone} />}
      </div>

      {phone && onQuery && (
        <div className={pad}>
          <label className="-mt-4 flex h-10 items-center gap-2 rounded-xl bg-slate-100 px-3 text-slate-500">
            <Search className="size-4" />
            <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Apps, subjects and more" className="w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400" />
          </label>
        </div>
      )}

      {q ? (
        <section className={pad}>
          {results.length ? (
            <>
              <p className="mb-2 text-[12px] text-slate-500">{results.length} {results.length === 1 ? 'app' : 'apps'} for “{query.trim()}”</p>
              <AppList apps={results} accent={accent} onOpen={onOpen} />
            </>
          ) : (
            <div className="rounded-2xl bg-slate-50 px-6 py-10 text-center text-slate-500">
              <div className="mb-2 flex justify-center"><SearchArt accent={accent} size={120} /></div>
              <p className="font-medium text-slate-700">“{query.trim()}” isn’t available yet.</p>
              {requestsOn && <button onClick={() => onRequest(query.trim())} className="mt-2 font-semibold hover:underline" style={{ color: accent }}>Request it</button>}
            </div>
          )}
        </section>
      ) : (
        <>
          {heroApps.length > 0 && <Hero apps={heroApps} accent={accent} onOpen={onOpen} pad={pad} />}

          {featured.length > 0 && (
            <Shelf title="Recommended" pad={pad}>
              <div className={cn(phone ? '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1' : cn('grid gap-3', device === 'ipad' ? 'grid-cols-4' : 'grid-cols-4'))}>
                {featured.slice(0, 4).map((a) => <TallCard key={a.id} app={a} accent={accent} onOpen={onOpen} />)}
              </div>
            </Shelf>
          )}

          {/* All apps, filtered by category in place: one section instead of a category grid plus a long list */}
          <Shelf title="All apps" pad={pad}>
            <div className={cn('mb-3 flex gap-1.5', phone ? '-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]' : 'flex-wrap')}>
              {[null, ...categories].map((c) => {
                const on = cat === c
                const n = c ? apps.filter((a) => a.category === c).length : apps.length
                return (
                  <button key={c ?? 'all'} onClick={() => setCat(c)} className={cn('relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors', on ? 'text-white' : 'text-slate-600 ring-1 ring-black/10 hover:bg-slate-50')}>
                    {on && <motion.span layoutId={`store-cat-${device}`} transition={SPRING} className="absolute inset-0 rounded-full bg-slate-900" />}
                    <span className="relative">{c ?? 'All'}</span>
                    <span className={cn('relative tabular-nums', on ? 'text-white/60' : 'text-slate-400')}>{n}</span>
                  </button>
                )
              })}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cat ?? 'all'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
                <AppList apps={shown} accent={accent} onOpen={onOpen} />
              </motion.div>
            </AnimatePresence>
          </Shelf>

        </>
      )}
    </div>
  )
}

function Shelf({ title, sub, pad, children }: { title: string; sub?: string; pad: string; children: React.ReactNode }) {
  const phone = useDevice() === 'phone'
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={SPRING} className={pad}>
      <div className="mb-3">
        <h3 className={cn('font-bold tracking-tight text-slate-900', phone ? 'text-[19px]' : 'text-[17px]')}>{title}</h3>
        {sub && <p className="text-[12px] text-slate-500">{sub}</p>}
      </div>
      {children}
    </motion.section>
  )
}

/**
 * Featured apps as a banner, each slide in the app's own colour: deep on the left where the words
 * sit, brightening to the app's colour on the right where the logo is. The logo always sits in the
 * same place, the centre of a set of rings, so slides change colour and content but never layout.
 */
function Hero({ apps, accent, onOpen, pad }: { apps: CatalogApp[]; accent: string; onOpen: (id: string) => void; pad: string }) {
  const device = useDevice()
  const phone = device === 'phone'
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const { state, install } = useInstall()
  const SLIDE = 6000
  useEffect(() => {
    if (paused || apps.length < 2) return
    const t = setTimeout(() => setI((n) => (n + 1) % apps.length), SLIDE)
    return () => clearTimeout(t)
  }, [paused, apps.length, i])
  const a = apps[i % apps.length]
  const C = cat(a.category)
  const s = state(a.id)
  const tint = a.tint || accent
  const step = (d: number) => setI((n) => (n + d + apps.length) % apps.length)
  const rise = (d: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { ...SPRING, delay: d } })
  // The logo's spot, shared by the rings, the glow and the logo itself
  const spot = phone ? { x: '78%', y: '30%' } : { x: '76%', y: '50%' }

  return (
    <div className={pad} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className={cn('relative isolate overflow-hidden rounded-[28px] bg-[#0b1220] text-white', phone ? 'h-[360px]' : device === 'ipad' ? 'h-[290px]' : 'h-[280px]')}>
        {/* Fallback colour if WebGL is off, then the live shader over it */}
        <div className="absolute inset-0 transition-[background] duration-700" style={{ background: phone ? `linear-gradient(180deg, ${mix(tint, 85)}, ${mix(tint, 30)})` : `linear-gradient(100deg, ${mix(tint, 28)} 0%, ${mix(tint, 50)} 45%, ${mix(tint, 85)} 100%)` }} />
        <HeroShader tint={tint} spot={phone ? { x: 0.78, y: 0.3 } : { x: 0.76, y: 0.5 }} vertical={phone} className="absolute inset-0 size-full" />
        <AnimatePresence initial={false}>
          <motion.div
            key={a.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            drag={phone ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 50) step(info.offset.x < 0 ? 1 : -1) }}
            className="absolute inset-0"
          >
            {/* Rings around the logo's spot */}
            <div className="pointer-events-none absolute" style={{ left: spot.x, top: spot.y }}>
              {[170, 270, 390, 530].map((d, n) => (
                <motion.span key={d} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: 0.05 * n }} className="absolute rounded-full border border-white" style={{ width: d, height: d, left: -d / 2, top: -d / 2, opacity: 0.22 - n * 0.045 }} />
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-white/[0.06] to-transparent" />

            {/* Logo, always centred on its spot, with a slow float */}
            <div className="absolute" style={{ left: spot.x, top: spot.y }}>
              <motion.div initial={{ scale: 0.7, opacity: 0, x: '-50%', y: '-50%' }} animate={{ scale: 1, opacity: 1, x: '-50%', y: '-50%' }} transition={{ ...SPRING, delay: 0.08 }}>
                <motion.div animate={{ y: [0, -6, 0] }} transition={{ delay: 0.6, duration: 5, repeat: Infinity, ease: 'easeInOut' }} className="drop-shadow-[0_24px_36px_rgba(0,0,0,0.4)]">
                  <AppLogo name={a.name} size={phone ? 80 : 104} />
                </motion.div>
              </motion.div>
            </div>

            {/* Words */}
            <div className={cn('absolute flex flex-col', phone ? 'inset-x-0 bottom-0 px-6 pb-12' : 'inset-y-0 left-0 w-[54%] justify-center pl-9')}>
              <motion.span {...rise(0.04)} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/85 ring-1 ring-white/20">
                <C.icon className="size-3.5" /> {a.category}
              </motion.span>
              <motion.h3 {...rise(0.08)} className={cn('mt-3 font-bold leading-[1.08] tracking-tight', phone ? 'text-[26px]' : 'text-[32px]')}>{C.pitch}</motion.h3>
              <motion.p {...rise(0.12)} className={cn('mt-2 max-w-sm text-[13px] leading-relaxed text-white/75', 'line-clamp-1')}>{a.description}</motion.p>
              <motion.div {...rise(0.16)} className="mt-5 flex items-center gap-1">
                <motion.button
                  whileTap={s === 'idle' ? { scale: 0.96 } : undefined}
                  onClick={() => s === 'idle' && install(a.id)}
                  className="relative inline-flex h-10 min-w-0 shrink items-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-white px-4 text-[13px] font-semibold text-slate-900 shadow-lg shadow-black/20"
                >
                  {s === 'installing' && <motion.span className="absolute inset-y-0 left-0 opacity-25" style={{ background: tint }} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.8, ease: 'easeInOut' }} />}
                  <span className="relative inline-flex items-center gap-2">
                    {s === 'idle' ? <><Download className="size-4 shrink-0" style={{ color: tint }} /> {phone ? 'Get' : `Get ${a.name}`}</> : s === 'installing' ? 'Installing…' : <><Check className="size-4 text-emerald-600" /> Installed</>}
                  </span>
                </motion.button>
                <button onClick={() => onOpen(a.id)} className="group inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                  Learn more <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide progress: the active pill fills while it plays */}
        {apps.length > 1 && (
          <div className={cn('absolute bottom-5 z-10 flex items-center gap-1.5', phone ? 'left-6' : 'left-9')}>
            {apps.map((x, n) => (
              <button key={x.id} onClick={() => setI(n)} aria-label={`Show ${x.name}`} className={cn('relative h-1.5 overflow-hidden rounded-full bg-white/30 transition-all', n === i ? 'w-7' : 'w-1.5 hover:bg-white/50')}>
                {n === i && <motion.span key={`${i}-${paused}`} className="absolute inset-y-0 left-0 rounded-full bg-white" initial={{ width: paused ? '100%' : '0%' }} animate={{ width: '100%' }} transition={{ duration: paused ? 0 : SLIDE / 1000, ease: 'linear' }} />}
              </button>
            ))}
          </div>
        )}
        {!phone && apps.length > 1 && (
          <div className="absolute bottom-4 right-5 z-10 flex gap-1.5">
            <button onClick={() => step(-1)} aria-label="Previous" className="flex size-8 items-center justify-center rounded-full bg-black/15 text-white ring-1 ring-white/20 backdrop-blur hover:bg-black/25"><ChevronLeft className="size-4" /></button>
            <button onClick={() => step(1)} aria-label="Next" className="flex size-8 items-center justify-center rounded-full bg-black/15 text-white ring-1 ring-white/20 backdrop-blur hover:bg-black/25"><ChevronRight className="size-4" /></button>
          </div>
        )}
      </div>
    </div>
  )
}

/** The app colour blended toward deep ink: pct is how much of the app colour stays. */
const mix = (hex: string, pct: number) => `color-mix(in oklab, ${hex} ${pct}%, #0b1220)`

/** Editorial card for one app, the "Teachers’ pick" shelf. */
function TallCard({ app, accent, onOpen }: { app: CatalogApp; accent: string; onOpen: (id: string) => void }) {
  const phone = useDevice() === 'phone'
  const { state, install } = useInstall()
  return (
    <motion.div whileHover={{ y: -3 }} transition={SPRING} className={cn('flex flex-col rounded-2xl bg-white p-4 ring-1 ring-black/[0.07] transition-shadow hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.3)]', phone && 'w-[88%] shrink-0 snap-start')}>
      <button onClick={() => onOpen(app.id)} className="text-left">
        <AppLogo name={app.name} size={56} />
        <p className="mt-3 truncate text-[14px] font-semibold text-slate-900">{app.name}</p>
        <p className="truncate text-[12px] text-slate-500">{app.category}</p>
        <p className="mt-1 line-clamp-2 min-h-[32px] text-[12px] text-slate-600">{app.description}</p>
      </button>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">{app.size}</span>
        <InstallButton state={state(app.id)} accent={accent} onClick={() => install(app.id)} />
      </div>
    </motion.div>
  )
}

function AppRow({ app, accent, onOpen, rank }: { app: CatalogApp; accent: string; onOpen: (id: string) => void; rank?: number }) {
  const phone = useDevice() === 'phone'
  const { state, install } = useInstall()
  return (
    <div className="flex items-center gap-3 py-2.5">
      {rank !== undefined && <span className="w-5 shrink-0 text-center text-[15px] font-semibold tabular-nums text-slate-400">{rank}</span>}
      <button onClick={() => onOpen(app.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <AppLogo name={app.name} size={phone ? 48 : 46} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">{app.name}</span>
          <span className="block truncate text-[12px] text-slate-500">{rank === undefined ? app.description : app.category}</span>
        </span>
      </button>
      <InstallButton state={state(app.id)} accent={accent} onClick={() => install(app.id)} />
    </div>
  )
}

function AppList({ apps, accent, onOpen }: { apps: CatalogApp[]; accent: string; onOpen: (id: string) => void }) {
  const device = useDevice()
  return (
    <ul className={cn(device === 'phone' ? 'divide-y divide-slate-100' : 'grid grid-cols-2 gap-x-6')}>
      {apps.map((a) => (
        <li key={a.id} className={cn(device !== 'phone' && 'border-b border-slate-100')}>
          <AppRow app={a} accent={accent} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  )
}

function CategoryHeader({ name, count }: { name: string; count: number }) {
  const C = cat(name)
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex size-12 items-center justify-center rounded-2xl text-white" style={{ background: C.tone }}><C.icon className="size-6" /></span>
      <div>
        <h2 className="text-[22px] font-bold tracking-tight">{name}</h2>
        <p className="text-slate-500">{count} {count === 1 ? 'app' : 'apps'} · {C.blurb}</p>
      </div>
    </div>
  )
}


function BackTo({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} data-color={color} className="mb-3 -ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeft className="size-4" /> {label}
    </button>
  )
}

/* ───────────── Manage apps ───────────── */

/** "1.2 GB" / "340 MB" → MB, for totals and sorting. */
const mb = (s: string) => {
  const m = s.match(/([\d.]+)\s*(KB|MB|GB)/i)
  return m ? Number(m[1]) * ({ KB: 0.001, MB: 1, GB: 1000 } as Record<string, number>)[m[2].toUpperCase()] : 0
}
const fmtMb = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} GB` : `${Math.round(n)} MB`)
const nextVersion = (v: string) => { const p = v.split('.'); p[p.length - 1] = String((Number(p[p.length - 1]) || 0) + 1); return p.join('.') }

function ManageButton({ apps, onClick, compact }: { apps: CatalogApp[]; onClick: () => void; compact?: boolean }) {
  const ins = useInstall()
  const n = apps.filter((a) => ins.state(a.id) === 'installed' && ins.hasUpdate(a.id)).length
  return (
    <button onClick={onClick} className={cn('relative inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 font-medium text-slate-700 hover:bg-slate-200', compact ? 'h-9 px-3.5 text-[13px]' : 'h-8 px-3.5 text-[12px]')}>
      <LayoutList className="size-4" /> Manage apps
      {n > 0 && <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">{n}</span>}
    </button>
  )
}

/** What each demo device holds, in MB: total capacity, the OS, and photos/files ("Other"). */
const DISK: Record<string, { total: number; system: number; other: number; label: string }> = {
  mac: { total: 256_000, system: 18_400, other: 61_300, label: 'Mac' },
  ipad: { total: 128_000, system: 9_800, other: 34_600, label: 'iPad' },
  phone: { total: 128_000, system: 8_900, other: 41_200, label: 'iPhone' },
}

/**
 * The device's storage, like a phone's Storage screen: one bar split into apps, system, other and
 * free. Apps take the brand colour because they are the part this screen lets you change.
 */
function StorageMeter({ appsMb, accent }: { appsMb: number; accent: string }) {
  const device = useDevice()
  const d = DISK[device]
  const used = d.system + d.other + appsMb
  const free = Math.max(d.total - used, 0)
  const parts = [
    { k: 'Apps', v: appsMb, c: accent },
    { k: 'System', v: d.system, c: '#64748B' },
    { k: 'Photos & files', v: d.other, c: '#CBD5E1' },
  ]
  const gb = (n: number) => `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)} GB`
  return (
    <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-black/[0.07]">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12px] font-medium text-slate-500">{d.label} storage</p>
        <p className="text-[12px] tabular-nums text-slate-500">{gb(free)} free</p>
      </div>
      <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-slate-900">
        {gb(used)} <span className="text-[13px] font-normal text-slate-500">of {gb(d.total)} used</span>
      </p>
      <div className="mt-3 flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-slate-100">
        {parts.map((p, i) => (
          <motion.span key={p.k} className="h-full first:rounded-l-full" style={{ background: p.c }} initial={{ width: 0 }} animate={{ width: `${Math.max((p.v / d.total) * 100, 3)}%` }} transition={{ ...SPRING, delay: i * 0.06 }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {[...parts, { k: 'Free', v: free, c: '#F1F5F9' }].map((p) => (
          <span key={p.k} className="inline-flex items-center gap-1.5 text-[12px] text-slate-600">
            <span className="size-2 rounded-full ring-1 ring-black/[0.06]" style={{ background: p.c }} />
            {p.k} <span className="tabular-nums text-slate-400">{fmtMb(p.v)}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Manage apps: one list of what's installed. Filters narrow it to apps with updates or the ones
 * the admin requires; each row offers Update when there is one, and Remove unless it's required.
 */
function ManageApps({ apps, branding, onBack, onOpen, pad }: { apps: CatalogApp[]; branding: Branding; onBack: () => void; onOpen: (id: string) => void; pad: string }) {
  const phone = useDevice() === 'phone'
  const accent = branding.accent
  const ins = useInstall()
  const installed = apps.filter((a) => ins.state(a.id) === 'installed')
  const pending = installed.filter((a) => ins.hasUpdate(a.id))
  const required = installed.filter((a) => ins.isRequired(a.id))
  const [filter, setFilter] = useState<'all' | 'updates' | 'required'>('all')
  const [sort, setSort] = useState<'name' | 'size' | 'recent'>('name')
  const [confirm, setConfirm] = useState<string | null>(null)
  const appsMb = installed.reduce((n, a) => n + mb(a.size), 0)
  const shown = (filter === 'updates' ? pending : filter === 'required' ? required : installed)
    .slice()
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'size' ? mb(b.size) - mb(a.size) : ins.installedAt(b.id) - ins.installedAt(a.id)))
  const updatingAll = pending.length > 0 && pending.every((a) => ins.busy(a.id) === 'updating')
  const chips = [['all', 'All', installed.length], ['updates', 'Updates', pending.length], ['required', 'Required', required.length]] as const

  return (
    <div className={cn(pad, 'py-5')}>
      <BackTo label="Apps" color={accent} onClick={onBack} />
      <h2 className={cn('font-bold tracking-tight', phone ? 'text-[26px]' : 'text-[22px]')}>Manage apps</h2>

      <StorageMeter appsMb={appsMb} accent={accent} />

      {/* Updates strip: only when there's something to do */}
      {pending.length > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: soft(accent, 8) }}>
          <RefreshCw className="size-4 shrink-0" style={{ color: accent }} />
          <p className="min-w-0 flex-1 truncate text-[13px] text-slate-700">
            <b className="font-semibold text-slate-900">{pending.length} {pending.length === 1 ? 'update' : 'updates'}</b> available · {fmtMb(pending.reduce((n, a) => n + mb(a.size), 0))}
          </p>
          <button onClick={() => pending.forEach((a) => ins.update(a.id))} disabled={updatingAll} className="h-8 shrink-0 rounded-full px-4 text-[12px] font-semibold text-white disabled:opacity-60" style={{ background: accent }}>
            {updatingAll ? 'Updating…' : 'Update all'}
          </button>
        </div>
      )}

      {/* Filters + sort */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {chips.map(([k, l, n]) => (
          <button key={k} onClick={() => setFilter(k)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors', filter === k ? 'text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')} style={filter === k ? { background: accent } : undefined}>
            {l} <span className={cn('tabular-nums', filter === k ? 'text-white/75' : 'text-slate-400')}>{n}</span>
          </button>
        ))}
        <span className="flex-1" />
        <label className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-8 rounded-full bg-slate-100 px-2.5 font-medium text-slate-800 outline-none">
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="recent">Recently installed</option>
          </select>
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl bg-slate-50 px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-white ring-1 ring-black/[0.06]" style={{ color: accent }}><Check className="size-5" /></span>
          <p className="mt-3 font-semibold text-slate-900">{filter === 'updates' ? 'All apps are up to date' : filter === 'required' ? 'No required apps' : 'No apps installed yet'}</p>
          <p className="text-slate-500">{filter === 'all' ? 'Get them from the catalog.' : 'Nothing to do here.'}</p>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {shown.map((a) => {
              const b = ins.busy(a.id)
              const req = ins.isRequired(a.id)
              const upd = ins.hasUpdate(a.id)
              const asking = confirm === a.id
              return (
                <motion.li key={a.id} layout exit={{ opacity: 0, height: 0 }} className={cn('flex items-center gap-3 py-3 transition-opacity', b === 'removing' && 'opacity-40')}>
                  <button onClick={() => onOpen(a.id)} className="shrink-0"><AppLogo name={a.name} size={44} /></button>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-semibold text-slate-900">{a.name}</span>
                      {req && <span title="Your admin requires this app, so it can’t be removed." className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-600"><Lock className="size-2.5" /> Required</span>}
                    </span>
                    <span className="block truncate text-[12px] text-slate-500">
                      {upd ? <>{a.version} → <span style={{ color: accent }}>{nextVersion(a.version)}</span></> : `v${a.version}`} · {a.size !== '—' ? a.size : 'Small'}
                    </span>
                    {b === 'updating' && (
                      <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-slate-100">
                        <motion.span className="block h-full rounded-full" style={{ background: accent }} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2, ease: 'easeInOut' }} />
                      </span>
                    )}
                  </span>
                  {asking ? (
                    <span className="flex shrink-0 items-center gap-1.5">
                      <button onClick={() => setConfirm(null)} className="h-7 rounded-full px-3 text-[12px] font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                      <button onClick={() => { ins.remove(a.id); setConfirm(null) }} className="h-7 rounded-full bg-red-600 px-3 text-[12px] font-semibold text-white hover:bg-red-700">Remove</button>
                    </span>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1.5">
                      {upd ? (
                        <button onClick={() => ins.update(a.id)} disabled={!!b} className="h-7 min-w-[78px] rounded-full px-3 text-[12px] font-semibold disabled:opacity-60" style={{ background: soft(accent, 12), color: accent }}>
                          {b === 'updating' ? 'Updating…' : 'Update'}
                        </button>
                      ) : (
                        !phone && <button className="h-7 min-w-[78px] rounded-full bg-slate-100 px-3 text-[12px] font-semibold text-slate-900 hover:bg-slate-200">Open</button>
                      )}
                      <button
                        onClick={() => !req && setConfirm(a.id)}
                        disabled={req || !!b}
                        title={req ? 'Required by your admin' : 'Remove'}
                        aria-label={`Remove ${a.name}`}
                        className="flex size-7 items-center justify-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                      >
                        {req ? <Lock className="size-3.5" /> : <Trash2 className="size-3.5" />}
                      </button>
                    </span>
                  )}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}

/* ───────────── App page ───────────── */

/** Mock screenshots: a few frames in the app's colours so the page reads like a store listing. */
function Shots({ app }: { app: CatalogApp }) {
  const phone = useDevice() === 'phone'
  const C = cat(app.category)
  const frames = ['Get started', 'Work with your class', 'Share when you’re done']
  return (
    <div className={cn('-mx-1 flex gap-3 overflow-x-auto px-1 pb-1', phone && 'snap-x snap-mandatory')}>
      {frames.map((t, i) => (
        <div key={t} className={cn('relative shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/[0.06]', phone ? 'h-[300px] w-[160px] snap-start' : 'h-[200px] w-[300px]')} style={{ background: `linear-gradient(${150 + i * 40}deg, ${C.tone}22, ${C.tone}55)` }}>
          <p className="absolute left-4 top-4 max-w-[70%] text-[13px] font-semibold text-slate-800">{t}</p>
          <div className={cn('absolute rounded-xl bg-white shadow-lg ring-1 ring-black/5', phone ? 'inset-x-4 bottom-0 top-16' : 'bottom-0 left-8 right-8 top-12')}>
            <div className="flex items-center gap-2 border-b border-slate-100 p-2.5">
              <AppLogo name={app.name} size={20} />
              <span className="h-2 w-16 rounded-full bg-slate-200" />
            </div>
            <div className="space-y-2 p-3">
              <span className="block h-2 w-3/4 rounded-full bg-slate-200" />
              <span className="block h-2 w-1/2 rounded-full bg-slate-100" />
              <span className="mt-3 block h-12 rounded-lg" style={{ background: `${C.tone}26` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function AppDetail({ app, apps, branding, onBack, onOpen, pad }: { app: CatalogApp; apps: CatalogApp[]; branding: Branding; onBack: () => void; onOpen: (id: string) => void; pad: string }) {
  const device = useDevice()
  const phone = device === 'phone'
  const accent = branding.accent
  const { state, install } = useInstall()
  const similar = apps.filter((a) => a.id !== app.id && a.category === app.category).concat(apps.filter((a) => a.id !== app.id && a.category !== app.category)).slice(0, 4)
  const C = cat(app.category)
  const thumb = !!useThumbSlot()
  const st = state(app.id)

  return (
    <div className={cn(pad, phone ? 'pb-4 pt-1' : 'py-5')}>
      {thumb && (
        <ThumbAction>
          <motion.button whileTap={st === 'idle' ? { scale: 0.97 } : undefined} onClick={() => st === 'idle' && install(app.id)} disabled={st !== 'idle'} className="relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[15px] font-semibold shadow-lg" style={st === 'idle' ? { background: accent, color: '#fff' } : { background: '#fff', color: '#334155', boxShadow: '0 10px 24px -12px rgba(15,23,42,0.35), 0 0 0 1px rgba(0,0,0,0.06)' }}>
            {st === 'installing' && <motion.span className="absolute inset-y-0 left-0 opacity-15" style={{ background: accent }} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.8, ease: 'easeInOut' }} />}
            <span className="relative inline-flex items-center gap-2">
              {st === 'idle' ? <><Download className="size-4" /> Install</> : st === 'installing' ? 'Installing…' : <><Check className="size-4 text-emerald-600" /> Installed</>}
            </span>
          </motion.button>
        </ThumbAction>
      )}
      <BackTo label="Apps" color={accent} onClick={onBack} />

      {/* Header */}
      <div className={cn('flex gap-4', phone ? 'items-start' : 'items-center')}>
        <AppLogo name={app.name} size={phone ? 88 : 104} />
        <div className="min-w-0 flex-1">
          <h2 className={cn('font-bold leading-tight tracking-tight', phone ? 'text-[22px]' : 'text-[26px]')}>{app.name}</h2>
          <p className="text-slate-500">{app.publisher}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {!thumb && <InstallButton state={state(app.id)} accent={accent} onClick={() => install(app.id)} />}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"><ShieldCheck className="size-3.5" /> Approved by your school</span>
          </div>
        </div>
      </div>

      {/* Facts strip */}
      <div className="mt-5 grid grid-cols-4 divide-x divide-slate-100 rounded-2xl bg-slate-50 py-3 text-center ring-1 ring-black/[0.04]">
        {[
          ['Free', null, 'School licence'],
          ['4+', null, 'Age'],
          [app.size, null, 'Size'],
          [<C.icon key="i" className="mx-auto size-5 text-slate-500" />, null, app.category],
        ].map(([big, extra, small], i) => (
          <div key={i} className="min-w-0 px-2">
            <div className="text-[17px] font-bold text-slate-800">{big}</div>
            {extra && <div className="flex justify-center">{extra}</div>}
            <div className="truncate text-[11px] text-slate-500">{small}</div>
          </div>
        ))}
      </div>

      <section className="mt-6">
        <Shots app={app} />
      </section>

      <div className={cn('mt-6 grid gap-8', !phone && 'grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]')}>
        <div className="min-w-0 space-y-8">
          <section>
            <h3 className="mb-1.5 text-[17px] font-bold tracking-tight">About this app</h3>
            <p className="text-slate-700">{app.description}</p>
            <p className="mt-2 text-slate-600">Managed by your admin. Installs and updates automatically.</p>
          </section>

        </div>

        <aside className="min-w-0 space-y-8">
          <section>
            <h3 className="mb-2 text-[17px] font-bold tracking-tight">Information</h3>
            <dl className="divide-y divide-slate-100 rounded-2xl ring-1 ring-black/[0.07]">
              {[
                ['Publisher', app.publisher],
                ['Category', app.category],
                ['Version', app.version],
                ['Size', app.size],
                ['Works on', app.platforms.map((p) => PLATFORM_LABEL[p]).join(', ')],
                ['Age rating', '4+'],
                ['Managed by', 'Your school'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="truncate text-right font-medium text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {similar.length > 0 && (
            <section>
              <h3 className="mb-1 text-[17px] font-bold tracking-tight">You might also like</h3>
              <ul className="divide-y divide-slate-100">
                {similar.map((a) => <li key={a.id}><AppRow app={a} accent={accent} onOpen={onOpen} /></li>)}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
