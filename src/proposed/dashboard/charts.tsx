// Tiny charts for dashboard widgets: no library, brand colour for data, grey for structure.
import type { ReactNode } from 'react'
import { Link } from '@/lib/router'
import { cn } from '@/lib/utils'

export function BigNumber({ value, unit, caption }: { value: string | number; unit?: string; caption?: string }) {
  return (
    <div>
      <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
        {unit && <span className="ml-0.5 text-lg font-medium text-muted-foreground">{unit}</span>}
      </p>
      {caption && <p className="mt-1 text-xs text-muted-foreground">{caption}</p>}
    </div>
  )
}

/** Labelled horizontal bars. `dot` lets a status list show its status colour beside the label. */
export function BarList({ items, max }: { items: { label: string; count: number; dot?: string }[]; max?: number }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.count))
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label} className="space-y-1">
          <div className="flex items-center gap-2 text-sm">
            {i.dot && <span className={cn('size-2 shrink-0 rounded-full', i.dot)} />}
            <span className="flex-1 truncate text-foreground">{i.label}</span>
            <span className="tabular-nums text-muted-foreground">{i.count}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(i.count / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** A ring for one share of a whole, e.g. compliance. */
export function Ring({ percent, label }: { percent: number; label: string }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <div className="flex flex-col items-start gap-3 @[13rem]:flex-row @[13rem]:items-center @[13rem]:gap-4">
      <svg viewBox="0 0 80 80" className="size-16 shrink-0 -rotate-90 @[13rem]:size-20" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="9" className="stroke-secondary" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * c} ${c}`}
          className="stroke-brand"
        />
      </svg>
      <div>
        <p className="text-3xl font-semibold tabular-nums tracking-tight">
          {percent}
          <span className="text-lg text-muted-foreground">%</span>
        </p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

/** Columns over time. */
export function Columns({ points }: { points: { label: string; count: number }[] }) {
  const top = Math.max(1, ...points.map((p) => p.count))
  return (
    <div className="flex h-28 items-end gap-[3px]" role="img" aria-label={`${points.reduce((n, p) => n + p.count, 0)} in total`}>
      {points.map((p) => (
        <div key={p.label} title={`${p.label}: ${p.count}`} className="flex-1 rounded-t-sm bg-brand/80 hover:bg-brand" style={{ height: `${Math.max(4, (p.count / top) * 100)}%` }} />
      ))}
    </div>
  )
}

/** Two parts of a whole side by side, e.g. company-owned and BYOD. */
export function Split({ parts }: { parts: { label: string; count: number }[] }) {
  const total = Math.max(1, parts.reduce((n, p) => n + p.count, 0))
  return (
    <div className="space-y-3">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-secondary">
        {parts.map((p, i) => (
          <div key={p.label} className={i === 0 ? 'bg-brand' : 'bg-brand/35'} style={{ width: `${(p.count / total) * 100}%` }} />
        ))}
      </div>
      <ul className="space-y-1.5 text-sm">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={cn('size-2 rounded-full', i === 0 ? 'bg-brand' : 'bg-brand/35')} />
            <span className="flex-1">{p.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {p.count} · {Math.round((p.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A short list of rows, each optionally a link. */
export function Rows({ items, empty }: { items: { key: string; main: ReactNode; side?: ReactNode; to?: string }[]; empty: string }) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="-mx-1 divide-y">
      {items.map((i) => (
        <li key={i.key}>
          {i.to ? (
            <Link to={i.to} className="flex items-center gap-3 rounded px-1 py-2 text-sm hover:bg-secondary/60">
              <span className="min-w-0 flex-1 truncate">{i.main}</span>
              {i.side && <span className="shrink-0 text-xs text-muted-foreground">{i.side}</span>}
            </Link>
          ) : (
            <div className="flex items-center gap-3 px-1 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{i.main}</span>
              {i.side && <span className="shrink-0 text-xs text-muted-foreground">{i.side}</span>}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
