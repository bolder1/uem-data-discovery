import { PageHeader as UemPageHeader } from '@/components/common'
import type { ComponentType, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { Platform, RequestStatus } from '@/proposed/portal/lib/types'
import { Apple, Laptop, Smartphone, Tablet } from 'lucide-react'

/** The portal's pages use UEM's page header. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6">
      <UemPageHeader title={title} description={description} actions={actions} />
    </div>
  )
}

const TONES = {
  green: { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  amber: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  red: { dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/15' },
  slate: { dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-500/15' },
  blue: { dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-600/15' },
} as const
export type Tone = keyof typeof TONES

/** Status is always dot + label, never colour alone (DESIGN.md). */
export function StatusPill({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', TONES[tone].pill, className)}>
      <span className={cn('size-1.5 rounded-full', TONES[tone].dot)} />
      {children}
    </span>
  )
}

export function RequestStatusPill({ status }: { status: RequestStatus }) {
  if (status === 'approved') return <StatusPill tone="green">Approved</StatusPill>
  if (status === 'denied') return <StatusPill tone="red">Denied</StatusPill>
  return <StatusPill tone="amber">Pending review</StatusPill>
}

export function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  const Icon = platform === 'macOS' ? Laptop : platform === 'iPadOS' ? Tablet : Smartphone
  return <Icon className={cn('size-3.5', className)} aria-hidden />
}

export function PlatformChips({ platforms }: { platforms: Platform[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {platforms.map((p) => (
        <span key={p} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
          <PlatformIcon platform={p} className="size-3" />
          {p}
        </span>
      ))}
    </div>
  )
}

export function MacOnlyTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
      <Apple className="size-3" /> macOS only
    </span>
  )
}

export function EmptyState({ icon, art, title, description, action }: { icon: ReactNode; art?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {art ? <div className="mb-2">{art}</div> : <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">{icon}</div>}
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function AppIcon({ icon, tint, size = 40, className }: { icon: string; tint: string; size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[22%] shadow-sm ring-1 ring-black/5', className)}
      style={{ width: size, height: size, background: `linear-gradient(160deg, ${tint}dd, ${tint})`, fontSize: size * 0.48 }}
      aria-hidden
    >
      {icon}
    </span>
  )
}

export function Field({ label, hint, error, children, aside }: { label: string; hint?: string; error?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-800">{label}</span>
        {aside}
      </div>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

/* ───────── Audience (who sees it) ───────── */

import type { Audience } from '@/proposed/portal/lib/types'
import { GraduationCap, Presentation, Users } from 'lucide-react'

export type AudienceChoice = 'all' | Audience
export const toChoice = (a?: Audience[]): AudienceChoice => (!a || a.length !== 1 ? 'all' : a[0])
export const fromChoice = (c: AudienceChoice): Audience[] | undefined => (c === 'all' ? undefined : [c])

export const AUDIENCE_META: Record<AudienceChoice, { label: string; icon: typeof Users }> = {
  all: { label: 'Everyone', icon: Users },
  teacher: { label: 'Teachers', icon: Presentation },
  student: { label: 'Students', icon: GraduationCap },
}

/** Segmented "Everyone / Teachers / Students" control. */
export function AudiencePicker({ value, onChange, size = 'md' }: { value?: Audience[]; onChange: (a: Audience[] | undefined) => void; size?: 'sm' | 'md' }) {
  const cur = toChoice(value)
  return (
    <div className={cn('inline-flex rounded-lg bg-slate-100 p-0.5', size === 'sm' ? 'text-[11px]' : 'text-xs')} role="radiogroup" aria-label="Who sees it">
      {(Object.keys(AUDIENCE_META) as AudienceChoice[]).map((c) => {
        const M = AUDIENCE_META[c]
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={cur === c}
            onClick={() => onChange(fromChoice(c))}
            className={cn('inline-flex items-center gap-1 rounded-md font-medium transition-all', size === 'sm' ? 'px-1.5 py-0.5' : 'px-2 py-1', cur === c ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}
          >
            <M.icon className="size-3" /> {M.label}
          </button>
        )
      })}
    </div>
  )
}

/** Read-only tag for tables: nothing for everyone, a chip for one audience. */
export function AudienceTag({ value }: { value?: Audience[] }) {
  const c = toChoice(value)
  const M = AUDIENCE_META[c]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium', c === 'all' ? 'text-slate-500' : 'bg-slate-100 text-slate-600')}>
      <M.icon className="size-3" /> {M.label}
    </span>
  )
}

/* ───────── Proposed (not in the original brief) ───────── */


/**
 * Marks anything we added beyond the original requirements, so the team can decide
 * what ships. Hover for the reason.
 */
/** The portal app marked ideas beyond its brief; inside the Proposed console everything is proposed. */
export function ProposedTag(_props: { note?: string; className?: string }) {
  return null
}

/* ───────── Choice tiles (forms in sheets) ───────── */

import { Check as CheckIcon } from 'lucide-react'

export interface TileOption<T extends string> { value: T; label: string; sub?: string; icon: ComponentType<{ className?: string }> }

/** Icon tiles for picking one or several options. Calm: a dark border and a small check mark the pick. */
export function ChoiceTiles<T extends string>({ options, value, onChange, multiple, label }: { options: TileOption<T>[]; value: T[]; onChange: (v: T[]) => void; multiple?: boolean; label: string }) {
  return (
    <div role={multiple ? 'group' : 'radiogroup'} aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = value.includes(o.value)
        return (
          <button key={o.value} type="button" role={multiple ? 'checkbox' : 'radio'} aria-checked={on}
            onClick={() => onChange(multiple ? (on ? value.filter((x) => x !== o.value) : [...value, o.value]) : [o.value])}
            className={cn('relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all', on ? 'border-slate-900 bg-white shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50')}>
            <o.icon className={cn('size-5', on ? 'text-slate-900' : 'text-slate-400')} />
            <span>
              <span className={cn('block text-sm', on ? 'font-medium text-slate-900' : 'text-slate-700')}>{o.label}</span>
              {o.sub && <span className="block text-[11px] leading-snug text-slate-500">{o.sub}</span>}
            </span>
            <span className={cn('absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full transition-all', on ? 'bg-slate-900 text-white' : 'border border-slate-300')}>
              {on && <CheckIcon className="size-2.5" strokeWidth={3} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
