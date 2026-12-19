import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download,
  AlertTriangle, AppWindow, Archive, ArrowDown, ArrowUp, Film, Music, Play, ChevronUp, CircleStop, Maximize2, PanelTop, ArrowLeft, Bell, BellRing, CalendarDays, Cast, CheckCheck, ChevronRight, Clock, ExternalLink, FileImage, FileSpreadsheet, FileText,
  Folder, KeyRound, LayoutGrid, Link2, List, Lock, MapPin, Megaphone, MonitorSmartphone, Presentation, RefreshCw, Search, Send, ShieldCheck, Signal, Sparkles, Star, Wifi, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { timeAgo } from '@/proposed/portal/lib/format'
import type { Audience, Branding, ManagedDevice } from '@/proposed/portal/lib/types'
import { FILES, filesFor, inbox, noticesFor, threadsFor, useInbox, type FileKind, type ManagedFile, type Notice, type NoticeKind } from './inbox'
import { SPRING, useDevice , useThumbSlot } from './device'
import { ThumbAction } from './thumb-action'
import { SECTION_TONE, soft } from './tones'

/* ───────────── shared bits ───────────── */

function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  const phone = useDevice() === 'phone'
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className={cn('font-bold tracking-tight text-slate-900', phone ? 'text-[26px]' : 'text-[22px]')}>{title}</h2>
        {sub && <p className="mt-0.5 text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

function Wrap({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  const d = useDevice()
  return <div className={cn('mx-auto', d === 'phone' ? 'px-4 pb-4 pt-2' : cn('px-8 py-7', wide ? 'max-w-6xl' : 'max-w-4xl'))}>{children}</div>
}

function Back({ label, onClick, color }: { label: string; onClick: () => void; color: string }) {
  return (
    <button onClick={onClick} data-color={color} className="mb-3 -ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeft className="size-4" /> {label}
    </button>
  )
}

function Tile({ icon: I, tone }: { icon: LucideIcon; tone: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: `${tone}17`, color: tone }}>
      <I className="size-[18px]" />
    </span>
  )
}

/* ───────────── Notifications ───────────── */

export const KIND: Record<NoticeKind, { icon: LucideIcon; tone: string; label: string }> = {
  alert: { icon: AlertTriangle, tone: '#475569', label: 'Alert' },
  update: { icon: RefreshCw, tone: '#475569', label: 'Update' },
  announcement: { icon: Megaphone, tone: '#475569', label: 'Announcement' },
  app: { icon: Sparkles, tone: '#475569', label: 'New app' },
}

/** The bell's quick view can ask the full page to open on one notification. */
let pendingNotice: string | null = null
export const openNoticeNext = (id: string) => { pendingNotice = id }

export function NotificationsView({ branding, who }: { branding: Branding; who: Audience }) {
  const s = useInbox()
  const device = useDevice()
  const list = noticesFor(s, who)
  const [openId, setOpenId] = useState<string | null>(() => { const id = pendingNotice; pendingNotice = null; return id })
  const split = device !== 'phone'
  const open = list.find((n) => n.id === openId) ?? (split ? list[0] : undefined)
  const unread = list.filter((n) => !n.read)
  const earlier = list.filter((n) => n.read)

  const choose = (n: Notice) => { setOpenId(n.id); inbox.markRead(n.id) }

  const row = (n: Notice) => {
    const K = KIND[n.kind]
    const on = split && open?.id === n.id
    return (
      <li key={n.id}>
        <button onClick={() => choose(n)} className={cn('relative flex w-full items-start gap-3 px-4 py-3 text-left transition-colors', on ? 'bg-slate-50' : 'hover:bg-slate-50')}>
          {on && <motion.span layoutId="notice-on" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-slate-900" />}
          <Tile icon={K.icon} tone={K.tone} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className={cn('truncate', n.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900')}>{n.title}</span>
              {!n.read && <span className="size-2 shrink-0 rounded-full" style={{ background: branding.accent }} aria-label="Unread" />}
            </span>
            <span className="mt-0.5 block truncate text-[12px] text-slate-500">{n.body}</span>
            <span className="mt-0.5 block text-[11px] text-slate-400">{n.from} · {timeAgo(n.at)}</span>
          </span>
          {!split && <ChevronRight className="mt-2 size-4 shrink-0 text-slate-300" />}
        </button>
      </li>
    )
  }

  const listPane = (
    <div>
      {list.length === 0 ? (
        <div className="rounded-2xl bg-slate-50 px-6 py-12 text-center text-slate-500">
          <Bell className="mx-auto mb-2 size-7 text-slate-300" />
          <p className="font-medium text-slate-700">No notifications</p>
          <p className="mt-1">You’re all caught up.</p>
        </div>
      ) : (
        <>
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07]">
          {unread.length > 0 && <p className="border-b border-slate-100 bg-slate-50/60 px-4 py-1.5 text-[11px] font-semibold text-slate-500">New</p>}
          <ul className="divide-y divide-slate-100">{unread.map(row)}</ul>
          {earlier.length > 0 && <p className="border-y border-slate-100 bg-slate-50/60 px-4 py-1.5 text-[11px] font-semibold text-slate-500">Earlier</p>}
          <ul className="divide-y divide-slate-100">{earlier.map(row)}</ul>
        </div>
        </>
      )}
    </div>
  )

  const detail = (n: Notice) => {
    const K = KIND[n.kind]
    return (
      <motion.article key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white p-6 ring-1 ring-black/[0.07]">
        <div className="flex items-center gap-3">
          <Tile icon={K.icon} tone={K.tone} />
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', n.kind === 'alert' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600')}>{K.label}</span>
        </div>
        <h3 className="mt-4 text-[18px] font-semibold leading-snug text-slate-900">{n.title}</h3>
        <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{n.body}</p>
        <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-[12px]">
          <div><dt className="flex items-center gap-1 text-slate-400"><Clock className="size-3.5" /> Received</dt><dd className="mt-0.5 font-medium text-slate-700">{new Date(n.at).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</dd></div>
          <div><dt className="flex items-center gap-1 text-slate-400"><ShieldCheck className="size-3.5" /> From</dt><dd className="mt-0.5 font-medium text-slate-700">{n.from}</dd></div>
        </dl>
      </motion.article>
    )
  }

  const markAll = unread.length > 0 && (
    <button onClick={() => inbox.markAllRead(who)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
      <CheckCheck className="size-4" /> Mark all read
    </button>
  )

  if (!split && open)
    return (
      <Wrap>
        <Back label="Notifications" onClick={() => setOpenId(null)} color={branding.accent} />
        {detail(open)}
      </Wrap>
    )

  return (
    <Wrap wide={split}>
      <PageTitle title="Notifications" action={markAll} />
      {split ? (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-5">
          {listPane}
          <div className="sticky top-0">{open ? detail(open) : null}</div>
        </div>
      ) : (
        listPane
      )}
    </Wrap>
  )
}

/* ───────────── Chat ───────────── */

function Avatar({ name, tone, online, size = 40 }: { name: string; tone: string; online?: boolean; size?: number }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('')
  return (
    <span className="relative shrink-0">
      <span className="flex items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: tone, fontSize: size * 0.36 }}>{initials}</span>
      {online !== undefined && <span className={cn('absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-white', online ? 'bg-emerald-500' : 'bg-slate-300')} />}
    </span>
  )
}

export function ChatView({ branding, who }: { branding: Branding; who: Audience }) {
  const s = useInbox()
  const device = useDevice()
  const phone = device === 'phone'
  const threads = threadsFor(s, who)
  const [openId, setOpenId] = useState<string | null>(phone ? null : threads[0]?.id ?? null)
  const open = threads.find((t) => t.id === openId)
  useEffect(() => { if (openId) inbox.openThread(openId) }, [openId, open?.messages.length])

  const list = (
    <ul className={cn(phone ? 'space-y-1' : 'space-y-0.5')}>
      {threads.map((t) => {
        const last = t.messages[t.messages.length - 1]
        const on = !phone && t.id === openId
        return (
          <li key={t.id}>
            <button onClick={() => setOpenId(t.id)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', on ? 'bg-slate-100' : 'hover:bg-slate-50')}>
              <Avatar name={t.name} tone={t.tone} online={t.online} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn('truncate', t.unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-800')}>{t.name}</span>
                  <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(last.at)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className={cn('truncate text-[12px]', t.unread ? 'text-slate-700' : 'text-slate-500')}>{last.from === 'me' ? 'You: ' : ''}{last.text}</span>
                  {t.unread > 0 && <span className="ml-auto flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white" style={{ background: branding.accent }}>{t.unread}</span>}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )

  if (phone && !open)
    return (
      <Wrap>
        <PageTitle title="Chat" sub="Message the help desk and school teams." />
        {list}
      </Wrap>
    )

  const convo = open && <Conversation key={open.id} threadId={open.id} branding={branding} onBack={phone ? () => setOpenId(null) : undefined} />

  if (phone) return <div className="flex h-full flex-col">{convo}</div>

  return (
    <div className="flex h-full min-h-0">
      <aside className="flex w-72 shrink-0 flex-col border-r border-slate-100 px-3 py-5">
        <p className="mb-3 px-3 text-[18px] font-bold tracking-tight">Chat</p>
        {list}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">{convo}</div>
    </div>
  )
}

function Conversation({ threadId, branding, onBack }: { threadId: string; branding: Branding; onBack?: () => void }) {
  const s = useInbox()
  const t = s.threads.find((x) => x.id === threadId)!
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const phone = useDevice() === 'phone'
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [t.messages.length, s.typing])
  const send = () => { if (!text.trim()) return; inbox.send(threadId, text.trim()); setText('') }
  const suggestions = ['My Wi-Fi isn’t working', 'I forgot my password', 'How do I get a new app?']

  return (
    <>
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3">
        {onBack && <button onClick={onBack} aria-label="Back" style={{ color: branding.accent }}><ArrowLeft className="size-5" /></button>}
        <Avatar name={t.name} tone={t.tone} online={t.online} size={34} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{t.name}</p>
          <p className="truncate text-[11px] text-slate-500">{s.typing === threadId ? 'typing…' : t.online ? t.role : `Offline · ${t.role}`}</p>
        </div>
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-slate-50/60 px-4 py-4">
        {t.messages.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING} className={cn('flex', m.from === 'me' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[78%] rounded-2xl px-3.5 py-2 leading-snug', m.from === 'me' ? 'rounded-br-md bg-slate-900 text-white' : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-black/[0.06]')}>
              {m.text}
              <span className={cn('mt-0.5 block text-right text-[10px]', m.from === 'me' ? 'text-white/70' : 'text-slate-400')}>{new Date(m.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </motion.div>
        ))}
        <AnimatePresence>
          {s.typing === threadId && (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex">
              <span className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3 ring-1 ring-black/[0.06]">
                {[0, 1, 2].map((i) => <motion.span key={i} className="size-1.5 rounded-full bg-slate-400" animate={{ y: [0, -3, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />)}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={end} />
      </div>
      {t.messages.filter((m) => m.from === 'me').length < 2 && t.online && (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto px-4 pt-2">
          {suggestions.map((q) => <button key={q} onClick={() => inbox.send(threadId, q)} className="shrink-0 rounded-full bg-white px-3 py-1 text-[12px] text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">{q}</button>)}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send() }} className={cn('flex shrink-0 items-center gap-2 px-4 py-3', phone && 'pb-28')}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.online ? 'Message' : 'Message (they’ll reply when back)'} className="h-10 min-w-0 flex-1 rounded-full bg-slate-100 px-4 outline-none ring-1 ring-transparent focus:bg-white focus:ring-slate-300" />
        <motion.button whileTap={{ scale: 0.92 }} type="submit" disabled={!text.trim()} aria-label="Send" className="flex size-10 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-40" style={{ background: branding.accent }}>
          <Send className="size-4" />
        </motion.button>
      </form>
    </>
  )
}

/* ───────────── Files ───────────── */

const FILE_ICON: Record<FileKind, { icon: LucideIcon; tone: string }> = {
  folder: { icon: Folder, tone: '#0ea5e9' },
  pdf: { icon: FileText, tone: '#dc2626' },
  doc: { icon: FileText, tone: '#2563eb' },
  sheet: { icon: FileSpreadsheet, tone: '#16a34a' },
  slides: { icon: Presentation, tone: '#ea580c' },
  image: { icon: FileImage, tone: '#9333ea' },
  video: { icon: Film, tone: '#0f766e' },
  audio: { icon: Music, tone: '#c2410c' },
  archive: { icon: Archive, tone: '#64748b' },
  link: { icon: Link2, tone: '#475569' },
}
const KIND_LABEL: Record<FileKind, string> = { folder: 'Folder', pdf: 'PDF', doc: 'Document', sheet: 'Spreadsheet', slides: 'Presentation', image: 'Image', video: 'Video', audio: 'Audio', archive: 'ZIP archive', link: 'Web link' }

/** Who shared it: its own owner, else the nearest folder above that names one, else IT. Like "Owner" in Drive. */
const ownerOf = (f: ManagedFile, where: ManagedFile[]) => f.owner ?? [...where].reverse().find((w) => w.owner)?.owner ?? 'IT Admin'

type Located = ManagedFile & { where: ManagedFile[]; by: string }
/** Every item in the tree with its path; folders too, so search can find them. */
function flatten(list: ManagedFile[], where: ManagedFile[] = []): Located[] {
  return list.flatMap((f) => {
    const me: Located = { ...f, where, by: ownerOf(f, where) }
    return f.kind === 'folder' ? [me, ...flatten(f.children ?? [], [...where, f])] : [me]
  })
}

/** "1.2 GB" → bytes, for sorting by size. */
const bytes = (s?: string) => {
  const m = s?.match(/([\d.]+)\s*(KB|MB|GB)/)
  return m ? Number(m[1]) * { KB: 1e3, MB: 1e6, GB: 1e9 }[m[2] as 'KB' | 'MB' | 'GB'] : 0
}
/** Items inside a folder, all levels down. */
const countDeep = (f: ManagedFile): number => (f.children ?? []).reduce((n, c) => n + (c.kind === 'folder' ? countDeep(c) : 1), 0)

/** A small picture of the file, the way Drive and OneDrive show a first page instead of a bare icon. */
function Thumb({ f, className }: { f: ManagedFile; className?: string }) {
  const F = FILE_ICON[f.kind]
  return (
    <div className={cn('relative overflow-hidden bg-slate-100', className)}>
      {f.kind === 'image' ? (
        <div className="absolute inset-0 bg-gradient-to-br from-sky-200 via-indigo-200 to-violet-300">
          <span className="absolute bottom-0 left-[10%] h-1/2 w-1/2 rounded-t-full bg-emerald-400/50" />
          <span className="absolute bottom-0 right-[5%] h-2/3 w-1/2 rounded-t-full bg-emerald-600/40" />
          <span className="absolute right-[18%] top-[18%] size-5 rounded-full bg-amber-200" />
        </div>
      ) : f.kind === 'slides' ? (
        <div className="absolute inset-x-[12%] top-[16%] bottom-0 rounded-t-md bg-white p-3 shadow-sm">
          <span className="block h-2 w-1/2 rounded" style={{ background: F.tone }} />
          <span className="mt-3 block h-10 rounded bg-orange-100" />
        </div>
      ) : f.kind === 'sheet' ? (
        <div className="absolute inset-x-[12%] top-[16%] bottom-0 grid grid-cols-4 gap-px rounded-t-md bg-slate-200 p-px shadow-sm">
          {Array.from({ length: 24 }).map((_, i) => <span key={i} className={cn('bg-white', i < 4 && 'bg-green-50')} />)}
        </div>
      ) : f.kind === 'video' ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/90"><Play className="ml-0.5 size-4 fill-slate-900 text-slate-900" /></span>
        </div>
      ) : f.kind === 'audio' ? (
        <div className="absolute inset-0 flex items-center justify-center gap-[3px] bg-orange-50">
          {[30, 55, 40, 75, 50, 90, 60, 35, 70, 45, 25, 55, 40].map((h, i) => <span key={i} className="w-1 rounded-full bg-orange-300" style={{ height: `${h * 0.45}%` }} />)}
        </div>
      ) : f.kind === 'archive' ? (
        <div className="absolute inset-0 flex items-center justify-center"><Archive className="size-9 text-slate-400" /></div>
      ) : f.kind === 'link' ? (
        <div className="absolute inset-0 flex items-center justify-center"><Link2 className="size-8 text-slate-400" /></div>
      ) : (
        <div className="absolute inset-x-[14%] top-[16%] bottom-0 space-y-1.5 rounded-t-md bg-white p-3 shadow-sm">
          <span className="block h-1.5 w-2/3 rounded bg-slate-300" />
          {[90, 80, 95, 70, 85, 60].map((w, i) => <span key={i} className="block h-1 rounded bg-slate-200" style={{ width: `${w}%` }} />)}
        </div>
      )}
    </div>
  )
}

function KindIcon({ f, size = 18 }: { f: ManagedFile; size?: number }) {
  const F = FILE_ICON[f.kind]
  return <F.icon className="shrink-0" style={{ width: size, height: size, color: f.kind === 'folder' ? '#64748b' : F.tone }} fill={f.kind === 'folder' ? '#cbd5e1' : 'none'} />
}

export function FilesView({ branding, who }: { branding: Branding; who: Audience }) {
  const device = useDevice()
  const phone = device === 'phone'
  const accent = branding.accent
  const root = filesFor(FILES, who)
  const everything = flatten(root)
  const all = everything.filter((f) => f.kind !== 'folder')
  const [sort, setSort] = useState<{ key: 'name' | 'updated' | 'size'; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const sortBy = (key: 'name' | 'updated' | 'size') => setSort((c) => ({ key, dir: c.key === key ? (c.dir === 1 ? -1 : 1) : key === 'name' ? 1 : -1 }))
  const order = (l: ManagedFile[]) => [...l].sort((x, y) => sort.dir * (sort.key === 'name' ? x.name.localeCompare(y.name, undefined, { numeric: true }) : sort.key === 'updated' ? x.updated.localeCompare(y.updated) : bytes(x.size) - bytes(y.size)))
  const [path, setPath] = useState<ManagedFile[]>([])
  const [mode, setMode] = useState<'list' | 'grid'>('list')
  const [tab, setTab] = useState<'all' | 'recent' | 'starred'>('all')
  const [q, setQ] = useState('')
  const [starred, setStarred] = useState<Record<string, boolean>>({ 'f-wifi': true })
  const [preview, setPreview] = useState<Located | null>(null)
  const thumbFiles = !!useThumbSlot()
  const star = (id: string) => setStarred((s) => ({ ...s, [id]: !s[id] }))
  const find = (f: ManagedFile): Located => everything.find((x) => x.id === f.id) ?? { ...f, where: path, by: ownerOf(f, path) }
  // A folder opens at its real place in the tree, so one found by search gets its full path
  const open = (f: ManagedFile) => (f.kind === 'folder' ? (setPath([...find(f).where, f]), setTab('all'), setQ('')) : setPreview(find(f)))
  const recent = [...all].sort((x, y) => y.updated.localeCompare(x.updated))

  const query = q.trim().toLowerCase()
  const here: ManagedFile[] = query
    ? everything.filter((f) => f.name.toLowerCase().includes(query))
    : tab === 'recent' ? recent : tab === 'starred' ? all.filter((f) => starred[f.id]) : path.length ? path[path.length - 1].children ?? [] : root
  const folders = order(here.filter((f) => f.kind === 'folder'))
  const files = tab === 'recent' && !query ? here.filter((f) => f.kind !== 'folder') : order(here.filter((f) => f.kind !== 'folder'))
  // List view puts folders and files in one table (folders first, like Finder); grid keeps folder tiles over file cards.
  const listView = mode === 'list' && !phone
  const rows = [...folders, ...files]
  const atTop = !path.length && tab === 'all' && !query
  const size = (f: ManagedFile) => {
    if (f.kind === 'link') return 'Link'
    if (f.kind !== 'folder') return f.size ?? ''
    const n = f.children?.length ?? 0
    return n === 0 ? 'Empty' : `${n} item${n === 1 ? '' : 's'}`
  }

  if (preview) {
    return (
      <Wrap wide>
        <Back label={preview.where.length ? preview.where[preview.where.length - 1].name : 'Files'} onClick={() => setPreview(null)} color={accent} />
        <div className={cn('grid gap-6', !phone && 'grid-cols-[minmax(0,1fr)_260px]')}>
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <KindIcon f={preview} size={22} />
              <p className="line-clamp-2 min-w-0 flex-1 break-words text-[16px] font-semibold text-slate-900" title={preview.name}>{preview.name}</p>
              <button onClick={() => star(preview.id)} aria-label={starred[preview.id] ? 'Remove star' : 'Add star'} className="rounded-full p-1.5 hover:bg-slate-100"><Star className={cn('size-4', starred[preview.id] ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} /></button>
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-black/[0.06]">
              {preview.kind === 'link' ? (
                <div className="flex flex-col items-center px-6 py-14 text-center text-slate-500">
                  <Link2 className="mb-2 size-7 text-slate-400" />
                  <p>{preview.url}</p>
                  <a href={preview.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 rounded-full px-4 py-1.5 font-medium text-white" style={{ background: accent }}>Open link <ExternalLink className="size-3.5" /></a>
                </div>
              ) : (
                <Thumb f={preview} className={cn('w-full', phone ? 'h-72' : 'h-[380px]')} />
              )}
            </div>
          </div>
          <aside className="space-y-4">
            {thumbFiles ? (
              <ThumbAction>
                <div className="flex gap-2">
                  <button aria-label="Make available offline" title="Make available offline" className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-lg ring-1 ring-black/[0.06]"><Download className="size-5" /></button>
                  <a href={preview.url ?? '#'} onClick={(e) => !preview.url && e.preventDefault()} className="flex h-12 flex-1 items-center justify-center rounded-2xl text-[15px] font-semibold text-white shadow-lg" style={{ background: accent }}>{preview.kind === 'link' ? 'Open' : 'Open in app'}</a>
                </div>
              </ThumbAction>
            ) : (
            <div className="grid gap-2">
              <a href={preview.url ?? '#'} onClick={(e) => !preview.url && e.preventDefault()} className="flex h-10 items-center justify-center rounded-full font-semibold text-white" style={{ background: accent }}>{preview.kind === 'link' ? 'Open' : 'Open in app'}</a>
              <button className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-slate-100 font-medium text-slate-700 hover:bg-slate-200"><Download className="size-4" /> Make available offline</button>
            </div>
            )}
            <dl className="divide-y divide-slate-100 rounded-2xl text-[12px] ring-1 ring-black/[0.07]">
              {[
                ['Type', KIND_LABEL[preview.kind]],
                ['Size', size(preview)],
                ['Location', ['Files', ...preview.where.map((w) => w.name)].join(' › ')],
                ['Shared by', preview.by],
                ['Modified', timeAgo(preview.updated)],
                ['Access', 'Managed by school'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-3.5 py-2.5"><dt className="text-slate-500">{k}</dt><dd className="truncate text-right font-medium text-slate-800">{v}</dd></div>
              ))}
            </dl>
            <p className="flex items-start gap-1.5 text-[11px] text-slate-500"><Lock className="mt-px size-3.5 shrink-0" /> Managed file. It opens in school apps only and can’t be shared outside school.</p>
          </aside>
        </div>
      </Wrap>
    )
  }

  const title = query ? `Results for “${q.trim()}”` : tab === 'recent' ? 'Recent' : tab === 'starred' ? 'Starred' : path.length ? path[path.length - 1].name : 'Files'

  return (
    <Wrap wide>
      {/* Toolbar: search, filters, view */}
      <div className={cn('mb-5 flex gap-3', phone ? 'flex-col' : 'items-center')}>
        <h2 className={cn('font-bold tracking-tight text-slate-900', phone ? 'text-[26px]' : 'text-[22px]')}>Files</h2>
        <label className={cn('flex h-9 items-center gap-2 rounded-full bg-slate-100 px-3.5 text-slate-500', phone ? 'w-full' : 'ml-auto w-72')}>
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in Files" className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400" />
        </label>
      </div>
      <div className="mb-5 flex items-center gap-2">
        <div className="flex gap-1.5">
          {([['all', 'All files'], ['recent', 'Recent'], ['starred', 'Starred']] as const).map(([k, l]) => (
            <button key={k} onClick={() => { setTab(k); setPath([]); setQ('') }} className={cn('rounded-full px-3 py-1 text-[12px] font-medium ring-1 transition-colors', tab === k && !query ? 'ring-transparent' : 'text-slate-600 ring-black/10 hover:bg-slate-50')} style={tab === k && !query ? { background: '#0f172a', color: '#fff' } : undefined}>{l}</button>
          ))}
        </div>
        {!phone && (
          <div className="ml-auto flex rounded-full bg-slate-100 p-0.5">
            {([['list', List], ['grid', LayoutGrid]] as const).map(([k, I]) => (
              <button key={k} onClick={() => setMode(k)} aria-label={`${k} view`} aria-pressed={mode === k} className={cn('rounded-full px-2.5 py-1', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}><I className="size-4" /></button>
            ))}
          </div>
        )}
      </div>

      {atTop && recent.length > 0 && (
        <section className="mb-7">
          <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">Suggested</h3>
          <div className={cn('grid gap-3', phone ? '-mx-4 flex snap-x overflow-x-auto px-4' : device === 'ipad' ? 'grid-cols-3' : 'grid-cols-4')}>
            {recent.slice(0, phone ? 4 : device === 'ipad' ? 3 : 4).map((f) => (
              <button key={f.id} onClick={() => setPreview(f)} className={cn('group overflow-hidden rounded-2xl bg-white text-left ring-1 ring-black/[0.07] transition-shadow hover:shadow-md', phone && 'w-[58%] shrink-0 snap-start')}>
                <Thumb f={f} className="h-28" />
                <div className="flex items-center gap-2 p-3">
                  <KindIcon f={f} size={16} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900">{f.name}</span><span className="block truncate text-[11px] text-slate-500">{f.by} shared · {timeAgo(f.updated)}</span></span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {!atTop && !query && tab === 'all' && (
        <nav className="-mt-2 mb-4 flex min-w-0 items-center gap-1 text-[13px]" aria-label="Folder path">
          <button onClick={() => setPath(path.slice(0, -1))} aria-label="Up one folder" title="Up one folder" className="mr-1 flex size-7 shrink-0 items-center justify-center rounded-full text-slate-500 ring-1 ring-black/10 hover:bg-slate-50 hover:text-slate-900"><ArrowUp className="size-3.5" /></button>
          <button onClick={() => setPath([])} className="shrink-0 rounded-md px-1.5 py-0.5 text-slate-500 hover:bg-slate-100">Files</button>
          {(() => {
            // Deep paths keep the last two folders; the middle folds into "…", which jumps one level up from them
            const keep = phone ? 1 : 2
            const hidden = path.length > keep + 1 ? path.slice(0, path.length - keep) : []
            const shown = hidden.length ? path.slice(-keep) : path
            return (
              <>
                {hidden.length > 0 && (
                  <span className="flex shrink-0 items-center gap-1"><ChevronRight className="size-3.5 text-slate-400" />
                    <button onClick={() => setPath(hidden)} title={hidden.map((h) => h.name).join(' › ')} className="rounded-md px-1.5 py-0.5 text-slate-500 hover:bg-slate-100">…</button>
                  </span>
                )}
                {shown.map((f, i) => (
                  <span key={f.id} className="flex min-w-0 items-center gap-1"><ChevronRight className="size-3.5 shrink-0 text-slate-400" />{i === shown.length - 1 ? <span className="truncate px-1.5 font-semibold text-slate-900">{f.name}</span> : <button onClick={() => setPath(path.slice(0, path.indexOf(f) + 1))} className="truncate rounded-md px-1.5 py-0.5 text-slate-500 hover:bg-slate-100">{f.name}</button>}</span>
                ))}
              </>
            )
          })()}
          {!phone && <span className="ml-auto shrink-0 pl-3 text-[12px] text-slate-400">{countDeep(path[path.length - 1])} files · shared by {ownerOf(path[path.length - 1], path.slice(0, -1))}</span>}
        </nav>
      )}
      {(query || tab !== 'all') && <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">{title}</h3>}

      {here.length === 0 ? (
        <div className="rounded-2xl bg-slate-50 px-6 py-12 text-center text-slate-500">
          {tab === 'starred' && !query ? <Star className="mx-auto mb-2 size-7 text-slate-300" /> : <Folder className="mx-auto mb-2 size-7 text-slate-300" />}
          {query ? 'No files match your search.' : tab === 'starred' ? 'Star files to find them here quickly.' : <>This folder is empty.<span className="mt-1 block text-[12px] text-slate-400">Files appear here when they’re shared with you.</span></>}
        </div>
      ) : (
        <>
          {folders.length > 0 && !listView && (
            <section className="mb-6">
              {(atTop || (folders.length > 0 && files.length > 0)) && <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">Folders</h3>}
              <div className={cn('grid gap-2.5', phone ? 'grid-cols-2' : device === 'ipad' ? 'grid-cols-3' : 'grid-cols-4')}>
                {folders.map((f) => (
                  <button key={f.id} onClick={() => open(f)} className="flex items-center gap-3 rounded-xl bg-slate-100/80 px-3.5 py-3 text-left transition-colors hover:bg-slate-200/70">
                    <KindIcon f={f} size={20} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900" title={f.name}>{f.name}</span><span className="block truncate text-[11px] text-slate-500">{query ? ['Files', ...find(f).where.map((w) => w.name)].join(' › ') : size(f)}</span></span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {(listView ? rows.length : files.length) > 0 && (
            <section>
              {!listView && (atTop || folders.length > 0) && <h3 className="mb-2.5 text-[13px] font-semibold text-slate-700">Files <span className="font-normal text-slate-400">{files.length}</span></h3>}
              {mode === 'grid' && !phone ? (
                <div className={cn('grid gap-3', device === 'ipad' ? 'grid-cols-3' : 'grid-cols-4')}>
                  {files.map((f) => {
                    const L = find(f)
                    return (
                      <div key={f.id} className="group relative overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07] transition-shadow hover:shadow-md">
                        <button onClick={() => open(f)} className="block w-full text-left">
                          <div className="flex items-center gap-2 px-3 pt-3"><KindIcon f={f} size={16} /><span className="min-w-0 flex-1 truncate font-medium text-slate-900">{f.name}</span></div>
                          <Thumb f={f} className="mx-3 mt-2.5 h-28 rounded-lg" />
                          <p className="px-3 py-2.5 text-[11px] text-slate-500">{L.by} · {timeAgo(f.updated)}</p>
                        </button>
                        <button onClick={() => star(f.id)} aria-label="Star" className={cn('absolute right-2 top-2 rounded-full p-1 hover:bg-slate-100', !starred[f.id] && 'opacity-0 group-hover:opacity-100')}><Star className={cn('size-3.5', starred[f.id] ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} /></button>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl ring-1 ring-black/[0.07]">
                  {!phone && (
                    <div className="grid grid-cols-[minmax(0,1fr)_140px_100px_80px_32px] gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] font-medium text-slate-500">
                      {([['name', 'Name'], [null, 'Shared by'], ['updated', 'Modified'], ['size', 'Size']] as const).map(([k, l]) =>
                        k && !(tab === 'recent' && !query) ? (
                          <button key={l} onClick={() => sortBy(k)} className={cn('inline-flex items-center gap-1 text-left hover:text-slate-900', sort.key === k && 'text-slate-900')}>
                            {l}{sort.key === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                          </button>
                        ) : <span key={l}>{l}</span>,
                      )}
                      <span />
                    </div>
                  )}
                  <ul className="divide-y divide-slate-100">
                    {(listView ? rows : files).map((f) => {
                      const L = find(f)
                      const isFolder = f.kind === 'folder'
                      return (
                        <li key={f.id} className={cn('group items-center gap-3 px-4 hover:bg-slate-50', phone ? 'flex py-3' : 'grid grid-cols-[minmax(0,1fr)_140px_100px_80px_32px] py-2.5')}>
                          <button onClick={() => open(f)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                            <KindIcon f={f} />
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-slate-900" title={f.name}>{f.name}</span>
                              {(phone || query || tab !== 'all') && <span className="block truncate text-[11px] text-slate-500">{phone ? `${L.by} · ${timeAgo(f.updated)}` : ['Files', ...L.where.map((w) => w.name)].join(' › ')}</span>}
                            </span>
                          </button>
                          {!phone && <><span className="truncate text-[12px] text-slate-600">{L.by}</span><span className="text-[12px] text-slate-600">{timeAgo(f.updated)}</span><span className="text-[12px] tabular-nums text-slate-600">{size(f)}</span></>}
                          {isFolder ? <button onClick={() => open(f)} aria-label={`Open ${f.name}`} className="justify-self-center rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"><ChevronRight className="size-3.5" /></button> : <button onClick={() => star(f.id)} aria-label="Star" className={cn('justify-self-center rounded-full p-1 hover:bg-slate-200/60', !starred[f.id] && !phone && 'opacity-0 group-hover:opacity-100')}><Star className={cn('size-3.5', starred[f.id] ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} /></button>}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </Wrap>
  )
}

/* ───────────── Screen share (Remote Cast) ───────────── */

function useElapsed(since: string | null) {
  const [, tick] = useState(0)
  useEffect(() => { if (!since) return; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) }, [since])
  if (!since) return '0:00'
  const s = Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * How a live session is shown: full screen, a pill at the top of the window, or tucked into a
 * small chip in the top bar. Shared by the overlay, the top bar and the Screen share page.
 */
type CastMode = 'full' | 'pill' | 'tucked'
let castMode: CastMode = 'full'
const castListeners = new Set<() => void>()
const setCastMode = (m: CastMode) => { castMode = m; castListeners.forEach((f) => f()) }
const expandCast = () => setCastMode('full')
function useCastMode() {
  return useSyncExternalStore((f) => { castListeners.add(f); return () => { castListeners.delete(f) } }, () => castMode)
}

export function CastView({ branding }: { branding: Branding }) {
  const thumb = !!useThumbSlot()
  const s = useInbox()
  const c = s.cast
  const phone = useDevice() === 'phone'
  const elapsed = useElapsed(c.startedAt)
  const live = c.status === 'live'
  const admin = c.admin.split(' (')[0]

  return (
    <Wrap>
      <PageTitle title="Screen share" />
      <motion.section layout className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07]">
        <AnimatePresence mode="wait">
          <motion.div key={c.status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('flex gap-5 p-5', phone ? 'flex-col' : 'items-center')}>
            {/* Who's on the other side */}
            <span className="relative shrink-0">
              <span className={cn('flex size-14 items-center justify-center rounded-2xl text-[17px] font-semibold', c.status === 'none' ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white')}>
                {c.status === 'none' ? <Cast className="size-6" /> : admin.slice(0, 1)}
              </span>
              {(c.status === 'available' || live) && <span className={cn('absolute -right-1 -top-1 size-3.5 rounded-full ring-[3px] ring-white', live ? 'bg-red-500' : 'bg-emerald-500')}><span className="absolute inset-0 animate-ping rounded-full bg-inherit opacity-60" /></span>}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-slate-900">
                {c.status === 'available' && `${admin} is ready to help`}
                {c.status === 'joining' && `Connecting to ${admin}…`}
                {live && `Sharing with ${admin} · ${elapsed}`}
                {c.status === 'none' && 'No session right now'}
              </p>
              <p className="mt-0.5 text-slate-500">
                {c.status === 'available' && 'Nothing is shared until you join.'}
                {c.status === 'joining' && 'This takes a moment.'}
                {live && 'View only. You can stop at any time.'}
                {c.status === 'none' && 'We’ll let you know when one starts.'}
              </p>
            </div>
            {thumb ? (
              <ThumbAction><div className="flex gap-2 [&>*]:h-12 [&>*]:flex-1 [&>*]:justify-center [&>*]:rounded-2xl [&>*]:text-[15px] [&>*]:font-semibold">
              {c.status === 'available' && <motion.button whileTap={{ scale: 0.97 }} onClick={inbox.joinCast} className="h-10 rounded-full px-5 font-medium text-white" style={{ background: branding.accent }}>Join session</motion.button>}
              {c.status === 'joining' && <span className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-100 px-5 font-medium text-slate-600"><RefreshCw className="size-4 animate-spin" /> Connecting</span>}
              {live && <button onClick={expandCast} className="h-10 rounded-full bg-slate-900 px-5 font-medium text-white">Open full screen</button>}
              {live && <button onClick={inbox.leaveCast} className="h-10 rounded-full px-4 font-medium text-red-600 hover:bg-red-50">Stop</button>}
              {c.status === 'none' && <button onClick={inbox.startCastDemo} className="h-9 rounded-full px-4 text-[12px] font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">Demo: start a session</button>}
              </div></ThumbAction>
            ) : (
              <div className="flex shrink-0 gap-2">
              {c.status === 'available' && <motion.button whileTap={{ scale: 0.97 }} onClick={inbox.joinCast} className="h-10 rounded-full px-5 font-medium text-white" style={{ background: branding.accent }}>Join session</motion.button>}
              {c.status === 'joining' && <span className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-100 px-5 font-medium text-slate-600"><RefreshCw className="size-4 animate-spin" /> Connecting</span>}
              {live && <button onClick={expandCast} className="h-10 rounded-full bg-slate-900 px-5 font-medium text-white">Open full screen</button>}
              {live && <button onClick={inbox.leaveCast} className="h-10 rounded-full px-4 font-medium text-red-600 hover:bg-red-50">Stop</button>}
              {c.status === 'none' && <button onClick={inbox.startCastDemo} className="h-9 rounded-full px-4 text-[12px] font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">Demo: start a session</button>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        <p className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 text-[12px] text-slate-500">
          <ShieldCheck className="size-4 shrink-0 text-slate-400" /> Encrypted. Only the admin who started it can see your screen.
        </p>
      </motion.section>

      <h3 className="mb-2 mt-7 text-[13px] font-semibold text-slate-900">History</h3>
      {s.castHistory.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-slate-500">No sessions yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-black/[0.07]">
          {s.castHistory.map((h) => (
            <li key={h.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 text-[13px] font-semibold text-slate-600">{h.admin.slice(0, 1)}</span>
              <span className="min-w-0 flex-1"><span className="block font-medium text-slate-900">{h.admin}</span><span className="block text-[11px] text-slate-400">{timeAgo(h.at)} · {h.minutes} min</span></span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', h.status === 'ended' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700')}>{h.status === 'ended' ? 'Ended' : 'Suspended'}</span>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  )
}

/**
 * Screen share while it's happening, over the whole device: what the admin sees, their pointer
 * moving across it, and the controls that matter (time, minimise, stop). Minimised, it becomes a
 * small pill that follows you around the portal, so it's never forgotten.
 */
export function CastOverlay({ onChat }: { onChat?: () => void }) {
  const s = useInbox()
  const c = s.cast
  const device = useDevice()
  const phone = device === 'phone'
  const mode = useCastMode()
  const min = mode !== 'full'
  const setMin = (v: boolean) => setCastMode(v ? 'pill' : 'full')
  const elapsed = useElapsed(c.startedAt)
  const admin = c.admin.split(' (')[0]
  const on = c.status === 'joining' || c.status === 'live'
  useEffect(() => { if (c.status === 'joining') setCastMode('full') }, [c.status])

  return (
    <AnimatePresence>
      {on && !min && (
        <motion.div key="full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 z-[60] flex flex-col bg-[#0b0f17] text-white">
          {/* Top bar */}
          <div className={cn('flex shrink-0 items-center gap-3', phone ? 'px-5 pb-3 pt-14' : 'px-5 py-3')}>
            {c.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-300 ring-1 ring-red-400/30">
                <span className="relative size-2 rounded-full bg-red-500"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /></span> LIVE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/70"><RefreshCw className="size-3 animate-spin" /> Connecting</span>
            )}
            <p className="min-w-0 flex-1 truncate font-medium text-white/90">{c.status === 'live' ? <>Sharing with {admin}{!phone && <span className="text-white/40"> · view only</span>}</> : `Connecting to ${admin}…`}</p>
            {c.status === 'live' && <span className="font-mono text-[13px] tabular-nums text-white/70">{elapsed}</span>}
            {c.status === 'live' && (
              <button onClick={() => setMin(true)} className="rounded-full px-3 py-1.5 text-[12px] font-medium text-white/70 ring-1 ring-white/15 hover:bg-white/10 hover:text-white">Minimise</button>
            )}
          </div>

          {/* What's being shared: your screen, framed, with the admin's pointer moving over it */}
          <div className="flex min-h-0 flex-1 items-center justify-center px-6 pb-2">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: c.status === 'live' ? 1 : 0.5 }}
              transition={SPRING}
              className={cn('relative w-full overflow-hidden rounded-2xl bg-[#f4f5f7] shadow-[0_0_0_2px_rgba(239,68,68,0.7),0_30px_80px_-20px_rgba(0,0,0,0.8)]', phone ? 'aspect-[9/16] max-h-full max-w-[260px]' : 'aspect-[16/10] max-h-full max-w-[720px]')}
            >
              <ScreenMock phone={phone} />
              {c.status === 'live' && (
                <motion.div
                  className="pointer-events-none absolute left-0 top-0"
                  animate={{ x: phone ? [40, 170, 90, 60, 40] : [120, 420, 300, 520, 120], y: phone ? [120, 220, 330, 180, 120] : [90, 140, 260, 300, 90] }}
                  transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <svg viewBox="0 0 24 24" className="size-5 drop-shadow"><path d="M4 3l7 17 2.5-7L21 10.5z" fill="#ef4444" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                  <span className="ml-3 rounded-md bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow">{admin}</span>
                </motion.div>
              )}
              {c.status === 'joining' && <div className="absolute inset-0 flex items-center justify-center bg-black/30"><RefreshCw className="size-7 animate-spin text-white/80" /></div>}
            </motion.div>
          </div>

          {/* Controls */}
          <div className={cn('flex shrink-0 items-center justify-center gap-2', phone ? 'px-5 pb-10 pt-4' : 'px-5 pb-5 pt-3')}>
            <span className="hidden items-center gap-1.5 text-[12px] text-white/45 sm:inline-flex"><ShieldCheck className="size-4" /> Encrypted</span>
            <span className="flex-1" />
            {onChat && c.status === 'live' && <button onClick={() => { setMin(true); onChat() }} className="h-10 rounded-full bg-white/10 px-4 font-medium text-white hover:bg-white/15">Message {admin}</button>}
            <motion.button whileTap={{ scale: 0.97 }} onClick={inbox.leaveCast} className="h-10 rounded-full bg-red-500 px-5 font-semibold text-white hover:bg-red-600">{c.status === 'live' ? 'Stop sharing' : 'Cancel'}</motion.button>
          </div>
        </motion.div>
      )}
      {c.status === 'live' && mode === 'pill' && (
        <motion.div key="pill" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={SPRING} className={cn('absolute left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0b0f17] py-1.5 pl-3 pr-1.5 text-[12px] text-white shadow-xl ring-1 ring-white/10', phone ? 'top-12' : 'top-2')}>
          <span className="relative size-2 rounded-full bg-red-500"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /></span>
          <button onClick={() => setMin(false)} className="font-medium hover:underline">Sharing · <span className="tabular-nums">{elapsed}</span></button>
          <button onClick={inbox.leaveCast} className="rounded-full bg-red-500 px-2.5 py-1 font-semibold hover:bg-red-600">Stop</button>
          <button onClick={() => setCastMode('tucked')} title="Hide. It stays in the top bar." aria-label="Hide sharing bar" className="flex size-6 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
            <ChevronUp className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * While a session is live and the pill is tucked away: a small red chip in the top bar, so it's
 * always clear the screen is shared. It opens a tiny menu with the quick actions.
 */
export function CastChip({ touch }: { touch?: boolean }) {
  const c = useInbox().cast
  const mode = useCastMode()
  const elapsed = useElapsed(c.startedAt)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  const show = c.status === 'live' && mode === 'tucked'
  return (
    <AnimatePresence>
      {show && (
        <motion.div ref={box} key="chip" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={SPRING} className="relative">
          <button onClick={() => setOpen((v) => !v)} aria-label={`Screen is being shared, ${elapsed}`} aria-expanded={open} className={cn('inline-flex items-center gap-1.5 rounded-full bg-red-50 font-semibold tabular-nums text-red-700 ring-1 ring-red-200 hover:bg-red-100', touch ? 'h-8 px-3 text-[12px]' : 'h-6 px-2 text-[11px]')}>
            <span className="relative size-1.5 rounded-full bg-red-500"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /></span>
            {elapsed}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }} className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl bg-white text-[13px] shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)] ring-1 ring-black/10">
                <p className="px-3 pb-1 pt-2.5 font-semibold text-slate-900">Sharing with {c.admin.split(' (')[0]}</p>
                <p className="px-3 pb-2 text-[11px] text-slate-500">View only · {elapsed}</p>
                <div className="border-t border-slate-100 p-1">
                  <button onClick={() => { setOpen(false); setCastMode('full') }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-slate-700 hover:bg-slate-50"><Maximize2 className="size-4 text-slate-400" /> Open full screen</button>
                  <button onClick={() => { setOpen(false); setCastMode('pill') }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-slate-700 hover:bg-slate-50"><PanelTop className="size-4 text-slate-400" /> Show sharing bar</button>
                  <button onClick={() => { setOpen(false); inbox.leaveCast() }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left font-medium text-red-600 hover:bg-red-50"><CircleStop className="size-4" /> Stop sharing</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * Sidebar safety cue: while the screen is shared, the Screen share item says so (a pulsing red
 * "Live" tag, or a dot when the sidebar is collapsed), whatever page you're on.
 */
export function CastLiveTag({ compact }: { compact?: boolean }) {
  const live = useInbox().cast.status === 'live'
  if (!live) return null
  return compact ? (
    <span className="absolute right-1 top-1 size-2.5 rounded-full bg-red-500 ring-2 ring-[#f4f4f6]"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /></span>
  ) : (
    <span className="relative inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-red-600 ring-1 ring-red-200">
      <span className="relative size-1.5 rounded-full bg-red-500"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /></span>Live
    </span>
  )
}

/** A plain picture of "your screen": a window with a sidebar and a document, enough to read as a desktop. */
function ScreenMock({ phone }: { phone: boolean }) {
  if (phone)
    return (
      <div className="absolute inset-0 grid grid-cols-4 content-start gap-3 p-5 pt-10">
        {Array.from({ length: 16 }).map((_, i) => <span key={i} className="aspect-square rounded-xl" style={{ background: ['#cbd5e1', '#e2e8f0', '#94a3b8', '#d1d5db'][i % 4] }} />)}
      </div>
    )
  return (
    <div className="absolute inset-0 p-[4%]">
      <div className="flex h-full overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-black/5">
        <div className="w-[22%] space-y-2 bg-slate-100 p-3">
          <div className="flex gap-1"><span className="size-2 rounded-full bg-red-300" /><span className="size-2 rounded-full bg-amber-300" /><span className="size-2 rounded-full bg-emerald-300" /></div>
          {Array.from({ length: 6 }).map((_, i) => <span key={i} className="block h-2 rounded bg-slate-300" style={{ width: `${60 + ((i * 17) % 35)}%` }} />)}
        </div>
        <div className="flex-1 space-y-2.5 p-5">
          <span className="block h-3 w-1/2 rounded bg-slate-300" />
          {Array.from({ length: 7 }).map((_, i) => <span key={i} className="block h-2 rounded bg-slate-200" style={{ width: `${70 + ((i * 23) % 28)}%` }} />)}
          <span className="mt-4 block h-16 w-2/3 rounded-md bg-slate-100" />
        </div>
      </div>
    </div>
  )
}

/* ───────────── Device (enrolment, info, access, SSO, about) ───────────── */

export function DeviceView({ device, branding, onSync, synced }: { device: ManagedDevice; branding: Branding; onSync: () => void; synced: string }) {
  const phone = useDevice() === 'phone'
  const accent = branding.accent
  const [syncing, setSyncing] = useState(false)
  const sync = () => { setSyncing(true); setTimeout(() => { onSync(); setSyncing(false) }, 1200) }
  const rows: [LucideIcon, string, string, string?][] = [
    [MonitorSmartphone, 'Device', device.name],
    [AppWindow, 'Model', device.model],
    [Sparkles, device.platform === 'macOS' ? 'macOS' : device.platform === 'iPadOS' ? 'iPadOS' : 'iOS', device.osVersion],
    [device.online ? Wifi : Signal, 'Network', device.online ? 'Connected' : 'Offline', device.online ? '#059669' : '#d97706'],
    [CalendarDays, 'Group', device.group],
  ]
  const section = 'rounded-2xl bg-white ring-1 ring-black/[0.07]'
  return (
    <Wrap>
      <PageTitle title="This device" />
      {/* Status: same light brand band as Home. One row on every device; on a phone Sync is an icon button so the text keeps its room. */}
      <div className={cn('flex items-center gap-3 rounded-2xl ring-1 ring-black/[0.05]', phone ? 'px-4 py-3' : 'px-5 py-4')} style={{ background: soft(accent, 7) }}>
        <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.04]', phone ? 'size-9' : 'size-11')} style={{ color: accent }}><ShieldCheck className={phone ? 'size-[18px]' : 'size-5'} /></span>
        <div className="min-w-0 flex-1">
          <p className={cn('font-bold leading-tight text-slate-900', phone ? 'text-[15px]' : 'text-[16px]')}>Device enrolled</p>
          <p className="truncate text-[12px] text-slate-500">{syncing ? 'Syncing…' : phone ? `Synced ${synced}` : `Managed by your organization · Synced ${synced}`}</p>
        </div>
        {phone ? (
          <button onClick={sync} disabled={syncing} aria-label="Sync now" title="Sync now" className="flex size-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-60" style={{ background: accent }}>
            <RefreshCw className={cn('size-4', syncing && 'animate-spin')} />
          </button>
        ) : (
          <button onClick={sync} disabled={syncing} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold text-white hover:brightness-110 disabled:opacity-60" style={{ background: accent }}>
            <RefreshCw className={cn('size-3.5', syncing && 'animate-spin')} /> {syncing ? 'Syncing…' : 'Sync now'}
          </button>
        )}
      </div>

      <h3 className="mb-2 mt-6 text-[13px] font-semibold text-slate-900">Device info</h3>
      <dl className={cn(section, 'divide-y divide-slate-100')}>
        {rows.map(([I, k, v, tone]) => (
          <div key={k} className="flex items-center gap-3 px-4 py-3">
            <I className="size-4 text-slate-400" />
            <dt className="text-slate-600">{k}</dt>
            <dd className="ml-auto truncate font-medium" style={{ color: tone ?? '#0f172a' }}>{v}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mb-2 mt-6 text-[13px] font-semibold text-slate-900">Access the school needs</h3>
      <ul className={cn(section, 'divide-y divide-slate-100')}>
        {[
          [MapPin, 'Location', 'Finds a lost device and checks it’s on campus during exams.', 'Required'],
          [BellRing, 'Notifications', 'Alerts from IT and the school.', 'On'],
        ].map(([I, k, d, v]) => {
          const Icon = I as LucideIcon
          return (
            <li key={k as string} className="flex items-center gap-3 px-4 py-3">
              <Tile icon={Icon} tone="#475569" />
              <span className="min-w-0 flex-1"><span className="block font-medium text-slate-900">{k as string}</span><span className="block text-[12px] text-slate-500">{d as string}</span></span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{v as string}</span>
            </li>
          )
        })}
      </ul>

      <h3 className="mb-2 mt-6 text-[13px] font-semibold text-slate-900">Single sign-on</h3>
      <div className={cn(section, 'flex items-start gap-3 p-4')}>
        <Tile icon={KeyRound} tone="#475569" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">Signed in as {device.userEmail}</p>
          <p className="mt-0.5 text-[12px] text-slate-500">Managed apps sign you in automatically.</p>
        </div>
      </div>

      <h3 className="mb-2 mt-6 text-[13px] font-semibold text-slate-900">About</h3>
      <dl className={cn(section, 'divide-y divide-slate-100')}>
        {[['App version', '2.4.0 (118)'], ['Managed by', 'miniOrange UEM'], ['Config version', `v${device.syncedVersion}`]].map(([k, v]) => (
          <div key={k} className="flex items-center px-4 py-3"><dt className="text-slate-600">{k}</dt><dd className="ml-auto font-medium text-slate-900">{v}</dd></div>
        ))}
      </dl>
    </Wrap>
  )
}

/* ───────────── iPhone “More” ───────────── */

export function MoreView({ items, onGo, accent, badges }: { items: { key: string; label: string; icon: LucideIcon; sub: string }[]; onGo: (k: string) => void; accent: string; badges: Record<string, number> }) {
  return (
    <Wrap>
      <PageTitle title="More" />
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07]">
        {items.map((it) => (
          <li key={it.key}>
            <button onClick={() => onGo(it.key)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50">
              <span className="flex size-9 items-center justify-center rounded-[10px]" data-accent={accent} style={{ background: soft(SECTION_TONE[it.key as keyof typeof SECTION_TONE] ?? '#495057', 14), color: SECTION_TONE[it.key as keyof typeof SECTION_TONE] ?? '#495057' }}><it.icon className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900">{it.label}</span><span className="block truncate text-[12px] text-slate-500">{it.sub}</span></span>
              {badges[it.key] > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-semibold text-white">{badges[it.key]}</span>}
              <ChevronRight className="size-4 text-slate-300" />
            </button>
          </li>
        ))}
      </ul>
    </Wrap>
  )
}
