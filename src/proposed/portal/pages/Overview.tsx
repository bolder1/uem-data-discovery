import { END_USER_PORTAL_URL } from '@/proposed/portal/lib/links'
import { useEffect, useState } from 'react'
import { Link } from '@/lib/router'
import { animate, motion } from 'motion/react'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Inbox, LayoutGrid, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTION_META, useStore } from '@/proposed/portal/lib/store'
import { useAuth } from '@/proposed/portal/lib/auth'
import { timeAgo } from '@/proposed/portal/lib/format'
import type { Platform, SectionKey } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { PlatformIcon, ProposedTag } from '@/proposed/portal/components/common'
import { AppLogo } from '@/proposed/portal/components/AppLogo'


/** Admin dashboard: what needs action first, then health, then setup at a glance. */
export function Overview() {
  const { devices, requests, latest, draft, audit } = useStore()
  const { user } = useAuth()
  const pending = requests.filter((r) => r.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const behind = devices.filter((d) => d.syncedVersion < latest.version)
  const upToDate = devices.length - behind.length
  const approved = requests.filter((r) => r.status === 'approved').length
  const decided = requests.filter((r) => r.status !== 'pending').length
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{hello}, {user?.name.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {pending.length === 0 ? 'No requests waiting for you.' : `${pending.length} ${pending.length === 1 ? 'request is' : 'requests are'} waiting for your approval.`}
          </p>
        </div>
        <Button asChild variant="outline" className="max-sm:hidden"><a href={END_USER_PORTAL_URL} target="_blank" rel="noreferrer">Open user portal <ArrowRight /></a></Button>
      </div>

      {/* ── Health ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="To approve" value={pending.length} sub={pending[0] ? `Oldest ${timeAgo(pending[0].createdAt)}` : 'All caught up'} icon={<Inbox />} to="/p/portal/approvals" tone={pending.length ? 'amber' : 'green'} />
        <Stat label="Approval rate" value={decided ? Math.round((approved / decided) * 100) : 0} suffix="%" sub={`${approved} of ${decided} decided`} icon={<CheckCircle2 />} />
        <Stat label="Up to date" value={upToDate} suffix={`/${devices.length}`} sub={`Version ${latest.version} · ${timeAgo(latest.publishedAt)}`} icon={<Smartphone />} to="/p/portal/devices" tone={behind.length ? 'amber' : 'green'} />
        <Stat label="Catalog apps" value={draft.catalog.length} sub={`${draft.catalog.filter((a) => a.featured).length} featured`} icon={<LayoutGrid />} to="/p/portal/catalog" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Panel title="Most requested apps" action={<ProposedTag note="Not in the brief: shows demand so you can add popular apps to the catalog." />}>
            <TopRequested />
          </Panel>
          <Panel title="Portal at a glance" action={<Link to="/p/portal/sections" className="text-sm font-medium text-blue-700 hover:underline">Edit setup</Link>}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/60 text-xs text-slate-500">
                  <th className="px-4 py-2 text-left font-medium">Section</th>
                  <th className="px-4 py-2 text-left font-medium">Teachers</th>
                  <th className="px-4 py-2 text-left font-medium">Students</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(Object.keys(SECTION_META) as SectionKey[]).map((k) => (
                  <tr key={k}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{SECTION_META[k].label}</td>
                    {(['teacher', 'student'] as const).map((a) => (
                      <td key={a} className="px-4 py-2.5">
                        <span className={cn('inline-flex items-center gap-1.5 text-xs', draft.sections[k][a] ? 'text-emerald-700' : 'text-slate-400')}>
                          <span className={cn('size-1.5 rounded-full', draft.sections[k][a] ? 'bg-emerald-500' : 'bg-slate-300')} />
                          {draft.sections[k][a] ? 'Visible' : 'Hidden'}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={`Rollout of version ${latest.version}`}>
            <div className="space-y-3 px-4 py-4">
              {(['macOS', 'iPadOS', 'iOS'] as Platform[]).map((p, i) => {
                const all = devices.filter((d) => d.platform === p)
                const done = all.filter((d) => d.syncedVersion === latest.version).length
                const pct = all.length ? Math.round((done / all.length) * 100) : 0
                return (
                  <div key={p}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-slate-700"><PlatformIcon platform={p} /> {p}</span>
                      <span className="tabular-nums text-slate-500">{done}/{all.length} synced</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <motion.div className={cn('h-full rounded-full', pct === 100 ? 'bg-emerald-500' : 'bg-blue-600')} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, delay: 0.1 + i * 0.1, ease: 'easeOut' }} />
                    </div>
                  </div>
                )
              })}
              <p className="pt-1 text-xs text-slate-500">Published {timeAgo(latest.publishedAt)} by {latest.publishedBy}: “{latest.note}”.</p>
            </div>
          </Panel>

          <Panel title="Recent activity">
            <ul className="space-y-3 px-4 py-4">
              {audit.slice(0, 6).map((a, i) => (
                <motion.li key={a.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex gap-2.5 text-sm">
                  <Clock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-700">{a.action}</p>
                    <p className="text-xs text-slate-400">{a.who} · {timeAgo(a.at)}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  )
}

function TopRequested() {
  const { requests } = useStore()
  const counts = new Map<string, { n: number; pending: number }>()
  for (const r of requests) {
    const c = counts.get(r.appName) ?? { n: 0, pending: 0 }
    c.n++
    if (r.status === 'pending') c.pending++
    counts.set(r.appName, c)
  }
  const rows = [...counts.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 5)
  const max = Math.max(1, ...rows.map(([, c]) => c.n))
  if (rows.length === 0) return <p className="px-4 py-6 text-sm text-slate-500">No requests yet.</p>
  return (
    <ul className="space-y-3 px-4 py-4">
      {rows.map(([name, c], i) => (
        <li key={name} className="flex items-center gap-3">
          <AppLogo name={name} size={28} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <span className="truncate font-medium text-slate-800">{name}</span>
              <span className="shrink-0 text-xs tabular-nums text-slate-500">{c.n} {c.n === 1 ? 'request' : 'requests'}{c.pending ? ` · ${c.pending} waiting` : ''}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <motion.div className="h-full rounded-full bg-blue-500" initial={{ width: 0 }} animate={{ width: `${(c.n / max) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.06, ease: 'easeOut' }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const c = animate(0, to, { duration: 0.8, ease: 'easeOut', onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [to])
  return <>{v}</>
}

function Stat({ label, value, suffix, sub, icon, to, tone }: { label: string; value: number; suffix?: string; sub: string; icon: React.ReactNode; to?: string; tone?: 'amber' | 'green' }) {
  const body = (
    <motion.div whileHover={to ? { y: -2 } : undefined} className="h-full rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow sm:p-4">
      <div className="flex items-center justify-between gap-2 text-slate-500 [&_svg]:size-4">
        <span className="truncate text-xs sm:text-sm">{label}</span>
        <span className={cn('shrink-0', tone === 'amber' && 'text-amber-500', tone === 'green' && 'text-emerald-500')}>{tone === 'amber' ? <AlertTriangle /> : icon}</span>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900"><CountUp to={value} />{suffix && <span className="text-base font-medium text-slate-400">{suffix}</span>}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500">{sub}</p>
    </motion.div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

export function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
