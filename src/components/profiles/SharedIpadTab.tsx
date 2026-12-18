// Shared iPad tab of the onboarding sheet: a dense settings list, like iPadOS Settings.
//   Access           — owner, sign-in type, domain.
//   People & storage — who may sign in, and how space is shared (per person or a fixed size each).
//   Timers           — guest and user session timeouts, auto-lock, passcode after lock.
import { useState } from 'react'
import { UsersRound, X } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { users } from '@/data/directory'
import type { SharedIpadSettings, Timed } from '@/data/profiles'

/** Rough storage per person on a 64 GB iPad, after ~14 GB of system. */
const perPersonGb = (n: number) => (n > 0 ? Math.max(1, Math.floor(50 / n)) : 0)
const timedText = (t: Timed) => `${t.value} ${t.unit === 'seconds' ? 'sec' : 'min'}`

type Props = { value: SharedIpadSettings; onChange: (p: Partial<SharedIpadSettings>) => void }

// ── Shared bits ───────────────────────────────────────────────────────────

const ownerList = (cur: string) => (cur && !users.some((u) => u.email === cur) ? [cur, ...users.map((u) => u.email)] : users.map((u) => u.email))

function OwnerSelect({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('w-full', !value && 'border-warning-400', className)} aria-label="Device owner"><SelectValue placeholder="Choose owner" /></SelectTrigger>
      <SelectContent className="max-h-72">{ownerList(value).map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
    </Select>
  )
}

/** Timer as one dropdown: Off or a common duration. Values not in the list show as-is. */
const TIMER_OPTS: [string, Timed | null][] = [
  ['off', null], ['30s', { on: true, value: '30', unit: 'seconds' }], ['1m', { on: true, value: '1', unit: 'minutes' }],
  ['2m', { on: true, value: '2', unit: 'minutes' }], ['5m', { on: true, value: '5', unit: 'minutes' }],
  ['15m', { on: true, value: '15', unit: 'minutes' }], ['30m', { on: true, value: '30', unit: 'minutes' }],
]
const timerKey = (t: Timed) => (!t.on ? 'off' : `${t.value}${t.unit === 'seconds' ? 's' : 'm'}`)

function TimerSelect({ value, onChange, label, className, size = 'default', disabled }: { value: Timed; onChange: (t: Timed) => void; label: string; className?: string; size?: 'sm' | 'default'; disabled?: boolean }) {
  const k = timerKey(value)
  const known = TIMER_OPTS.some(([o]) => o === k)
  return (
    <Select value={k} disabled={disabled} onValueChange={(v) => { const t = TIMER_OPTS.find(([o]) => o === v)?.[1]; onChange(t ?? { ...value, on: false }) }}>
      <SelectTrigger size={size} className={cn('w-[120px]', className)} aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        {!known && <SelectItem value={k}>{timedText(value)}</SelectItem>}
        {TIMER_OPTS.map(([o, t]) => <SelectItem key={o} value={o}>{t ? timedText(t) : 'Never'}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

/** Small "iPadOS 17+" marker. */
const Os = ({ v }: { v: string }) => <span className="rounded border px-1 text-[10px] leading-4 text-muted-foreground">{v}</span>

/** The on/off header every version shares, kept to one line. */
function MasterRow({ s, set, children }: { s: SharedIpadSettings; set: Props['onChange']; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', s.enabled ? 'bg-brand text-brand-foreground' : 'bg-secondary text-muted-foreground')}><UsersRound className="size-4.5" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Shared iPad</p>
        <p className="truncate text-xs text-muted-foreground">{children ?? (s.enabled ? 'On · several people per iPad' : 'Off · one person per iPad')}</p>
      </div>
      <Switch checked={s.enabled} onCheckedChange={(v) => set({ enabled: v })} aria-label="Enable Shared iPad" />
    </div>
  )
}

export function SharedIpadTab({ value: s, onChange: set }: Props) {
  return (
    <div className="space-y-5">
      <MasterRow s={s} set={set} />
      {s.enabled && (
        <>
          <List title="Access">
            <Line label="Owner" required><OwnerSelect value={s.owner} onChange={(v) => set({ owner: v })} className="w-[230px]" /></Line>
            <Line label="Sign-in" os="iPadOS 14.5+">
              <Seg value={s.guestOnly ? 'guest' : 'account'} onChange={(v) => set({ guestOnly: v === 'guest' })} options={[['account', 'Accounts'], ['guest', 'Guests only']]} />
            </Line>
            {!s.guestOnly && (
              <Line label="Domain" os="iPadOS 16+">
                <Input value={s.signInDomain} onChange={(e) => set({ signInDomain: e.target.value })} placeholder="company.com" className="h-8 w-[230px]" aria-label="Sign-in domain" />
              </Line>
            )}
          </List>

          <PeopleAndStorage s={s} set={set} />

          <List title="Timers">
            <Line label="Guest session timeout" os="iPadOS 14.5+"><TimerSelect size="sm" value={s.guestTimeout} onChange={(t) => set({ guestTimeout: t })} label="Guest session timeout" /></Line>
            <Line label="User session timeout" os="iPadOS 14.5+" hint={s.guestOnly ? 'not used with Guests only' : undefined}>
              <TimerSelect size="sm" disabled={s.guestOnly} value={s.userTimeout} onChange={(t) => set({ userTimeout: t })} label="User session timeout" />
            </Line>
            <Line label="Auto-lock" os="iPadOS 17+"><TimerSelect size="sm" value={s.autoLock} onChange={(t) => set({ autoLock: t })} label="Auto-lock" /></Line>
            <Line label="Passcode after lock" os="iPadOS 17+"><TimerSelect size="sm" value={s.passcodeAfterLock} onChange={(t) => set({ passcodeAfterLock: t })} label="Passcode after lock" /></Line>
          </List>
        </>
      )}
    </div>
  )
}

/**
 * Who can sign in and how much space each gets, in one card: the storage choice
 * sits under the people it divides between.
 *   Per person — set how many people share the iPad; space splits evenly.
 *   Size each  — give every person a fixed amount (MB), whatever the head count.
 * Guests-only iPads have no named people, so only "Size each" applies there.
 */
function PeopleAndStorage({ s, set }: { s: SharedIpadSettings; set: Props['onChange'] }) {
  const listed = s.allowedUsers.length
  const count = Number(s.userCount) || 0
  const mode = s.quotaOn || s.guestOnly ? 'quota' : 'people'
  return (
    <List title={s.guestOnly ? 'Storage' : 'People & storage'}>
      {!s.guestOnly && (
        <Line label="Allowed people" os="iPadOS 17+" stacked>
          <EmailChips value={s.allowedUsers} onChange={(v) => set({ allowedUsers: v })} />
          <p className="text-xs text-muted-foreground">{listed ? (listed === 1 ? 'Only this person can sign in.' : `Only these ${listed} people can sign in.`) : 'Leave empty to let anyone in the domain sign in.'}</p>
        </Line>
      )}
      <Line label="Storage" os="iPadOS 13.4+">
        <Seg value={mode} onChange={(v) => set({ quotaOn: v === 'quota' })} options={[['people', 'Per person'], ['quota', 'Size each']]} disabled={s.guestOnly ? ['people'] : []} />
      </Line>
      {mode === 'quota' ? (
        <Line label="Space for each person" indent>
          <span className="flex items-center gap-1.5"><Input type="number" min={0} value={s.quotaMb} onChange={(e) => set({ quotaMb: e.target.value })} placeholder="4096" className="h-8 w-24" aria-label="Space for each person in MB" /><span className="text-xs text-muted-foreground">MB</span></span>
        </Line>
      ) : (
        <Line label="People sharing" indent hint={`~${perPersonGb(count)} GB each`}>
          <span className="flex items-center gap-2">
            {listed > 0 && listed !== count && (
              <button type="button" onClick={() => set({ userCount: String(listed) })} className="text-xs font-medium text-brand hover:underline">Match list ({listed})</button>
            )}
            <Stepper value={count} onChange={(n) => set({ userCount: String(n) })} label="Number of people sharing" />
          </span>
        </Line>
      )}
    </List>
  )
}

function List({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h4 className="px-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{title}</h4>
      <div className="divide-y overflow-hidden rounded-xl border bg-card">{children}</div>
    </section>
  )
}

function Line({ label, os, required, hint, indent, stacked, children }: {
  label: string; os?: string; required?: boolean; hint?: string; indent?: boolean; stacked?: boolean; children: React.ReactNode
}) {
  return (
    <div className={cn('px-4 py-2.5', stacked ? 'space-y-2' : 'flex min-h-12 items-center justify-between gap-3', indent && 'bg-secondary/30 pl-8')}>
      <span className="flex items-center gap-1.5 text-sm">
        {label}{required && <span className="text-destructive">*</span>}{os && <Os v={os} />}
        {hint && <span className="text-xs text-muted-foreground">· {hint}</span>}
      </span>
      {children}
    </div>
  )
}

function Seg({ value, onChange, options, disabled = [] }: { value: string; onChange: (v: string) => void; options: [string, string][]; disabled?: string[] }) {
  return (
    <div className="inline-flex rounded-lg bg-secondary p-0.5" role="radiogroup">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} disabled={disabled.includes(v)} onClick={() => onChange(v)}
          className={cn('rounded-md px-3 py-1 text-sm transition-colors disabled:opacity-40', value === v ? 'bg-card font-medium shadow-xs' : 'text-muted-foreground hover:text-foreground')}>
          {l}
        </button>
      ))}
    </div>
  )
}

/** − n + control for small counts. */
function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-9 items-center rounded-md border" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} className="h-full px-3 text-muted-foreground hover:bg-secondary" aria-label="Fewer">−</button>
      <input value={value || ''} onChange={(e) => onChange(Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0))} inputMode="numeric" aria-label={label}
        className="h-full w-12 border-x bg-transparent text-center text-sm tabular-nums outline-none" />
      <button type="button" onClick={() => onChange(value + 1)} className="h-full px-3 text-muted-foreground hover:bg-secondary" aria-label="More">+</button>
    </div>
  )
}

/** Emails as removable chips; Enter or comma adds, suggestions come from the directory. */
function EmailChips({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim().replace(/,$/, '')
    if (t && !value.includes(t)) onChange([...value, t])
    setText('')
  }
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring/40">
      {value.map((e) => (
        <span key={e} className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs">
          {e}
          <button type="button" aria-label={`Remove ${e}`} onClick={() => onChange(value.filter((x) => x !== e))} className="text-muted-foreground hover:text-foreground"><X className="size-3" /></button>
        </span>
      ))}
      <input list="shared-ipad-users" value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={add} placeholder={value.length ? 'Add another' : 'Type an email or pick a person'}
        className="min-w-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" aria-label="Add a person who can sign in" />
      <datalist id="shared-ipad-users">{users.slice(0, 60).map((u) => <option key={u.id} value={u.email}>{u.name}</option>)}</datalist>
    </div>
  )
}
