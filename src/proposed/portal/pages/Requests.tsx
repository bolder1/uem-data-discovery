import { useState } from 'react'
import { Link, useNavigate, useParams } from '@/lib/router'
import { ArrowLeft, ArrowRight, Check, History, Inbox, Info, LayoutGrid, Users, WifiOff, X } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { useAuth } from '@/proposed/portal/lib/auth'
import { formatDateTime, timeAgo } from '@/proposed/portal/lib/format'
import type { RequestStatus } from '@/proposed/portal/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AudienceTag, EmptyState, Field, PageHeader, PlatformIcon, ProposedTag, RequestStatusPill } from '@/proposed/portal/components/common'
import { Checkbox } from '@/components/ui/checkbox'
import { DoneArt, RequestArt } from '@/proposed/portal/components/Illustrations'
import { AppLogo } from '@/proposed/portal/components/AppLogo'
import { ApprovalCard } from '@/proposed/portal/components/ApprovalCard'
import { ViewToggle, useViewMode } from '@/proposed/portal/components/ViewToggle'
import { AnimatePresence } from 'motion/react'
import { motion } from 'motion/react'

const TABS: { key: RequestStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'To review' },
  { key: 'approved', label: 'Approved' },
  { key: 'denied', label: 'Denied' },
  { key: 'all', label: 'All' },
]

export function Requests() {
  const { requests, devices } = useStore()
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('pending')
  const nav = useNavigate()
  const [mode, setMode] = useViewMode('approvals')
  const rows = requests.filter((r) => tab === 'all' || r.status === tab)

  return (
    <>
      <PageHeader title="Approvals" description="Requests users sent from the portal, with their form answers and the device they asked from." />
      <div className="mb-4 flex items-end gap-2 border-b border-slate-200">
      <div className="no-scrollbar -mb-px flex flex-1 gap-1 overflow-x-auto">
        {TABS.map((t) => {
          const n = t.key === 'all' ? requests.length : requests.filter((r) => r.status === t.key).length
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn('-mb-px border-b-2 px-3 pb-2 text-sm font-medium transition-colors', tab === t.key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800')}
            >
              {t.label} <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{n}</span>
            </button>
          )
        })}
      </div>
      <ViewToggle mode={mode} onChange={setMode} className="mb-1.5" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Inbox className="size-5" />} art={tab === 'pending' ? <DoneArt /> : <RequestArt />} title={tab === 'pending' ? 'Nothing to review' : 'No requests here'} description="New requests from the portal will appear in this list." />
      ) : mode === 'cards' ? (
        <div>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <AnimatePresence initial={false}>
            {rows.map((r) => r.status === 'pending' ? <ApprovalCard key={r.id} request={r} /> : <DecidedCard key={r.id} id={r.id} />)}
          </AnimatePresence>
          </div>
          {rows.some((r) => r.status === 'pending') && <p className="mt-2 hidden text-xs text-slate-400 [@media(pointer:coarse)]:block">Swipe right to approve, left to review.</p>}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request</TableHead>
                <TableHead>App</TableHead>
                <TableHead>Requested by</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-14 text-center"><span className="sr-only">Open</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const d = devices.find((x) => x.id === r.deviceId)
                return (
                  <TableRow key={r.id} className="group cursor-pointer hover:bg-blue-50/40" onClick={() => nav(`/p/portal/approvals/${r.id}`)}>
                    <TableCell className="font-mono text-xs text-slate-500">{r.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <AppLogo name={r.appName} size={34} />
                        <div>
                          <p className="font-medium text-slate-900">{r.appName}</p>
                          <p className="text-xs text-slate-500">{r.inCatalog ? 'In catalog' : 'Not in catalog'}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-600">{d?.user.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                        <div>
                          <p className="flex items-center gap-1.5 text-slate-800">{d?.user} {d && <AudienceTag value={[d.audience]} />}</p>
                          <p className="text-xs text-slate-500">{d?.group}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-slate-600">{d && <PlatformIcon platform={d.platform} />}{d?.name}</span>
                    </TableCell>
                    <TableCell className="text-slate-600">{timeAgo(r.createdAt)}</TableCell>
                    <TableCell><RequestStatusPill status={r.status} /></TableCell>
                    <TableCell className="text-center">
                      <Link to={`/p/portal/approvals/${r.id}`} aria-label={`Open ${r.id}`} className="inline-flex rounded-md p-1.5 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600 hover:bg-slate-100" onClick={(e) => e.stopPropagation()}>
                        <ArrowRight className="size-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}

const DENY_REASONS = ['Not approved for school use', 'There’s an approved alternative in the catalog', 'Needs a parent or guardian’s consent', 'Not available for this device']

/** Keyed by id so moving to the next request starts with a fresh decision form. */
export function RequestDetail() {
  const { id } = useParams()
  return <RequestDetailInner key={id} id={id} />
}

function RequestDetailInner({ id }: { id?: string }) {
  const { requests, devices, draft, decideRequest } = useStore()
  const { user } = useAuth()
  const nav = useNavigate()
  const r = requests.find((x) => x.id === id)
  const [choice, setChoice] = useState<'approved' | 'denied' | null>(null)
  const [note, setNote] = useState('')
  const [addToCatalog, setAddToCatalog] = useState(true)
  const [tried, setTried] = useState(false)
  const [justDecided, setJustDecided] = useState(false)

  if (!r)
    return (
      <EmptyState
        icon={<Inbox className="size-5" />}
        title="This request isn’t here any more"
        description="The person who sent it may have withdrawn it, or the demo data was reset."
        action={<Button asChild variant="outline"><Link to="/p/portal/approvals">Back to approvals</Link></Button>}
      />
    )

  const d = devices.find((x) => x.id === r.deviceId)
  const queue = requests.filter((x) => x.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const pos = queue.findIndex((x) => x.id === r.id)
  const next = queue.find((x) => x.id !== r.id)
  const sameApp = requests.filter((x) => x.id !== r.id && x.appName.toLowerCase() === r.appName.toLowerCase())
  const othersWaiting = sameApp.filter((x) => x.status === 'pending')
  const deniedBefore = sameApp.find((x) => x.status === 'denied' && x.deviceId === r.deviceId)
  const inDraft = draft.catalog.some((a) => a.name.toLowerCase() === r.appName.toLowerCase())
  const noteErr = tried && choice === 'denied' && !note.trim() ? 'Tell them why, so they know what to do next.' : ''
  const decided = r.status !== 'pending'

  const confirm = () => {
    setTried(true)
    if (!choice || (choice === 'denied' && !note.trim())) return
    decideRequest(r.id, choice, note.trim(), user?.name ?? 'School admin', { addToCatalog: choice === 'approved' && !inDraft && addToCatalog })
    setJustDecided(true)
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/p/portal/approvals" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="size-4" /> Approvals</Link>
        {pos >= 0 && queue.length > 1 && (
          <div className="flex items-center gap-1 text-sm text-slate-500">
            <span className="tabular-nums">{pos + 1} of {queue.length} waiting</span>
            <Button variant="ghost" size="icon-sm" aria-label="Previous request" disabled={pos === 0} onClick={() => nav(`/p/portal/approvals/${queue[pos - 1].id}`)}><ArrowLeft /></Button>
            <Button variant="ghost" size="icon-sm" aria-label="Next request" disabled={pos === queue.length - 1} onClick={() => nav(`/p/portal/approvals/${queue[pos + 1].id}`)}><ArrowRight /></Button>
          </div>
        )}
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <AppLogo name={r.appName} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-slate-900">{r.appName}</h1>
            <RequestStatusPill status={r.status} />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{r.id} · sent {formatDateTime(r.createdAt)} by {d?.user}</p>
        </div>
        <div className="flex w-full items-center gap-2 border-t border-slate-100 pt-3 xl:w-auto xl:border-0 xl:pt-0"><Timeline status={r.status} sent={r.createdAt} /> <ProposedTag className="max-md:hidden" note="Not in the brief: a visual step tracker." /></div>
      </motion.div>

      {/* Context the admin needs before deciding */}
      <div className="mb-6 space-y-2">
        {r.inCatalog && (
          <Notice tone="blue" icon={<Info className="size-4" />}>
            <b>{r.appName}</b> was already in the catalog when this was sent. {d?.user.split(' ')[0]} may be able to install it already; approving simply confirms.
          </Notice>
        )}
        {othersWaiting.length > 0 && (
          <Notice tone="amber" icon={<Users className="size-4" />}>
            {othersWaiting.length} more {othersWaiting.length === 1 ? 'person is' : 'people are'} waiting for {r.appName}:{' '}
            {othersWaiting.map((x, i) => (
              <span key={x.id}>{i > 0 && ', '}<Link className="font-medium underline-offset-2 hover:underline" to={`/p/portal/approvals/${x.id}`}>{devices.find((dd) => dd.id === x.deviceId)?.user}</Link></span>
            ))}
            . Adding it to the catalog covers everyone.
          </Notice>
        )}
        {deniedBefore && (
          <Notice tone="slate" icon={<History className="size-4" />}>
            You denied this for {d?.user.split(' ')[0]} before ({timeAgo(deniedBefore.decidedAt ?? deniedBefore.createdAt)}): “{deniedBefore.adminNote}”
          </Notice>
        )}
        {d && !d.online && (
          <Notice tone="slate" icon={<WifiOff className="size-4" />}>{d.name} is offline. {d.user.split(' ')[0]} sees your decision when it next connects.</Notice>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="self-start rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold text-slate-900">Their answers</h2>
          <dl className="divide-y divide-slate-100">
            <Row label="App"><span className="inline-flex items-center gap-2"><AppLogo name={r.appName} size={22} /> {r.appName}</span></Row>
            {r.fieldsSnapshot.filter((f) => !f.audience || !d || f.audience.includes(d.audience)).map((f) => {
              const v = r.answers[f.id]
              return (
                <Row key={f.id} label={f.label}>
                  {f.type === 'checkbox' ? (v ? <span className="inline-flex items-center gap-1 text-emerald-700"><Check className="size-4" /> Yes</span> : 'No') : v ? <span className="whitespace-pre-wrap">{String(v)}</span> : <span className="text-slate-400">Not answered</span>}
                </Row>
              )
            })}
          </dl>
          <div className="border-t border-slate-100 px-5 py-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Requested by</p>
            <div className="flex items-center gap-3">
              <span className={cn('flex size-9 items-center justify-center rounded-full text-xs font-semibold text-white', d?.audience === 'teacher' ? 'bg-teal-600' : 'bg-blue-600')}>{d?.user.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="flex items-center gap-1.5 font-medium text-slate-900">{d?.user} {d && <AudienceTag value={[d.audience]} />}</p>
                <p className="truncate text-xs text-slate-500">{d?.group} · {d?.name} ({d?.platform} {d?.osVersion})</p>
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <AnimatePresence mode="wait" initial={false}>
            {!decided ? (
              <motion.section key="decide" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">Your decision</h2>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Decision">
                  {([['approved', 'Approve', Check, 'emerald'], ['denied', 'Deny', X, 'red']] as const).map(([k, l, I, t]) => (
                    <button key={k} type="button" role="radio" aria-checked={choice === k} onClick={() => setChoice(k)}
                      className={cn('flex h-11 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium transition-all',
                        choice === k ? (t === 'emerald' ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm' : 'border-red-600 bg-red-600 text-white shadow-sm') : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50')}>
                      <I className="size-4" /> {l}
                    </button>
                  ))}
                </div>
                {tried && !choice && <p className="text-xs text-red-600">Choose Approve or Deny.</p>}

                <AnimatePresence initial={false}>
                  {choice === 'approved' && !inDraft && (
                    <motion.label key="add" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-start gap-2 overflow-hidden rounded-lg bg-slate-50 p-3 text-sm">
                      <Checkbox checked={addToCatalog} onCheckedChange={(v) => setAddToCatalog(!!v)} className="mt-0.5" />
                      <span>
                        <span className="font-medium text-slate-900">Also add {r.appName} to the App Catalog</span>
                        <span className="block text-xs text-slate-500">So {othersWaiting.length ? 'everyone asking' : 'others'} can install it. It goes out with your next publish.</span>
                      </span>
                    </motion.label>
                  )}
                  {choice === 'denied' && (
                    <motion.div key="reasons" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap gap-1.5 overflow-hidden">
                      {DENY_REASONS.map((x) => (
                        <button key={x} type="button" onClick={() => setNote(x)} className={cn('rounded-full border px-2.5 py-1 text-xs transition-colors', note === x ? 'border-red-300 bg-red-50 text-red-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>{x}</button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <Field label={choice === 'denied' ? 'Reason (required)' : 'Note to the user (optional)'} hint={`Shown in their My requests. ${note.length}/240`} error={noteErr}>
                  <Textarea rows={3} maxLength={240} value={note} onChange={(e) => setNote(e.target.value)} aria-invalid={!!noteErr} placeholder={choice === 'denied' ? 'Why it isn’t approved, and what to do instead' : 'e.g. Approved: it installs at your next sync.'} />
                </Field>
                <Button className={cn('h-10 w-full', choice === 'denied' && 'bg-red-600 hover:bg-red-700', choice === 'approved' && 'bg-emerald-600 hover:bg-emerald-700')} onClick={confirm}>
                  {choice === 'approved' ? `Approve ${r.appName}` : choice === 'denied' ? 'Deny request' : 'Confirm decision'}
                </Button>
              </motion.section>
            ) : (
              <motion.section key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={cn('rounded-xl border p-5 shadow-sm', r.status === 'approved' ? 'border-emerald-200 bg-emerald-50/60' : 'border-red-200 bg-red-50/50')}>
                <div className="flex items-center gap-3">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.05 }} className={cn('flex size-9 items-center justify-center rounded-full text-white', r.status === 'approved' ? 'bg-emerald-600' : 'bg-red-600')}>
                    {r.status === 'approved' ? <Check className="size-5" /> : <X className="size-5" />}
                  </motion.span>
                  <div>
                    <p className="font-semibold text-slate-900">{r.status === 'approved' ? 'Approved' : 'Denied'}</p>
                    <p className="text-xs text-slate-500">{r.decidedBy ?? 'School admin'} · {r.decidedAt ? formatDateTime(r.decidedAt) : ''}</p>
                  </div>
                </div>
                <p className="mt-3 rounded-lg bg-white/70 px-3 py-2 text-sm text-slate-700">{r.adminNote || <span className="text-slate-400">No note was added.</span>}</p>
                {r.addedToCatalog && <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-800"><LayoutGrid className="size-3.5" /> Added to the catalog draft. Publish to send it to devices.</p>}
                <p className="mt-2 text-xs text-slate-500">{d?.user.split(' ')[0]} sees this in My requests{d?.online ? '' : ' when their device reconnects'}.</p>
                {justDecided && (
                  <div className="mt-4 flex gap-2">
                    {next ? (
                      <Button className="flex-1" onClick={() => nav(`/p/portal/approvals/${next.id}`)}>Next request <ArrowRight /></Button>
                    ) : (
                      <p className="flex flex-1 items-center gap-1.5 text-sm font-medium text-emerald-800"><Check className="size-4" /> All caught up</p>
                    )}
                    <Button variant="outline" asChild><Link to="/p/portal/approvals">Approvals</Link></Button>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
          <p className="text-xs text-slate-500">Logged in the audit trail with your name and the time.</p>
        </div>
      </div>
    </>
  )
}

function Notice({ tone, icon, children }: { tone: 'blue' | 'amber' | 'slate'; icon: React.ReactNode; children: React.ReactNode }) {
  const t = { blue: 'bg-blue-50 text-blue-900 ring-blue-200', amber: 'bg-amber-50 text-amber-900 ring-amber-200', slate: 'bg-slate-100/70 text-slate-700 ring-slate-200' }[tone]
  return (
    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={cn('flex items-start gap-2 rounded-lg px-3 py-2 text-sm ring-1', t)}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </motion.p>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 px-5 py-3 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-slate-900">{children}</dd>
    </div>
  )
}

/** Sent → In review → Decision, with the current step filled. */
function Timeline({ status, sent }: { status: RequestStatus; sent: string }) {
  const steps = [
    { label: 'Sent', sub: timeAgo(sent), done: true },
    { label: 'In review', sub: status === 'pending' ? 'Now' : 'Done', done: true },
    { label: status === 'approved' ? 'Approved' : status === 'denied' ? 'Denied' : 'Decision', sub: status === 'pending' ? 'Waiting on you' : 'Done', done: status !== 'pending' },
  ]
  const tone = status === 'denied' ? 'bg-red-500' : status === 'approved' ? 'bg-emerald-500' : 'bg-blue-600'
  return (
    <ol className="flex items-start">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-start">
          <div className="flex w-24 flex-col items-center text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 400, damping: 22 }} className={cn('flex size-6 items-center justify-center rounded-full text-white', s.done ? (i === 2 ? tone : 'bg-blue-600') : 'bg-slate-200 text-slate-500')}>
              {s.done ? (i === 2 && status === 'denied' ? <X className="size-3.5" /> : <Check className="size-3.5" />) : <span className="size-1.5 rounded-full bg-slate-400" />}
            </motion.span>
            <span className="mt-1 text-xs font-medium text-slate-800">{s.label}</span>
            <span className="text-[11px] text-slate-500">{s.sub}</span>
          </div>
          {i < steps.length - 1 && (
            <span className="mt-3 h-0.5 w-8 overflow-hidden rounded bg-slate-200">
              <motion.span className="block h-full bg-blue-600" initial={{ width: 0 }} animate={{ width: steps[i + 1].done ? '100%' : '50%' }} transition={{ delay: 0.2 + i * 0.15, duration: 0.4 }} />
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

/** Read-only card for a request that's already decided. */
function DecidedCard({ id }: { id: string }) {
  const { requests, devices } = useStore()
  const r = requests.find((x) => x.id === id)!
  const d = devices.find((x) => x.id === r.deviceId)
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Link to={`/p/portal/approvals/${r.id}`} className="group flex items-center gap-4 bg-white px-5 py-4 transition-colors hover:bg-slate-50/80">
        <AppLogo name={r.appName} size={40} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm"><span className="font-semibold text-slate-900">{r.appName}</span><span className="text-slate-500">from {d?.user}</span></p>
          <p className="text-xs text-slate-400">{r.id} · {timeAgo(r.createdAt)}{r.adminNote ? ` · “${r.adminNote}”` : ''}</p>
        </div>
        <RequestStatusPill status={r.status} />
        <ArrowRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
      </Link>
    </motion.div>
  )
}
