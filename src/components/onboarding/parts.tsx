// Pieces both onboarding options share: the full-screen frame, answer tiles,
// the token key, the agent window on the PC, enrollment requests and the
// prototype's "Simulate" control.
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, FlaskConical, Monitor, ShieldHalf, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { TOKEN_KEY, type EnrollRequest } from '@/lib/onboarding'
import { requestStatus } from './meta'
import { onboardingActions } from '@/lib/useOnboarding'
import { useIsIdp } from '@/lib/look'
import { IDP_CHOICE_OFF, IDP_CHOICE_ON, IDP_FOCUS } from '@/components/ui/look'

/** Full-screen frame for the first-time screens: brand, an optional right-side action, centred content. */
export function OnboardingFrame({ aside, children, wide }: { aside?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-6 idp:h-13 idp:border-border-subtle">
        <Link to="/home" className="flex items-center gap-2.5" aria-label="miniOrange Endpoint Defence">
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-brand-foreground"><ShieldHalf className="size-5" /></span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-foreground">miniOrange</span>
            <span className="block text-xs text-muted-foreground">Endpoint Defence</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">{aside}</div>
      </header>
      <main className="flex flex-1 justify-center px-4 py-10 sm:px-6">
        <div className={cn('w-full', wide ? 'max-w-4xl' : 'max-w-2xl')}>{children}</div>
      </main>
    </div>
  )
}

/**
 * A selectable answer. Single choice draws a round radio, multi choice a square
 * check, so the admin knows before clicking whether picking one clears another.
 */
export function ChoiceTile({ on, onClick, icon: Icon, media, label, detail, mode = 'multi', compact, stack }: {
  on: boolean
  onClick: () => void
  icon?: LucideIcon
  /** A logo or other mark in place of the icon tile. */
  media?: ReactNode
  label: string
  detail?: string
  mode?: 'single' | 'multi'
  compact?: boolean
  /** Icon and check on top, label underneath: for short-label grids. */
  stack?: boolean
}) {
  const mark = media ?? (Icon && (
    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors', on ? 'bg-brand/10 text-brand' : 'bg-secondary text-muted-foreground')}>
      <Icon className="size-5" />
    </span>
  ))
  const control = mode === 'single' ? (
    <span className={cn('flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors', on ? 'border-brand' : 'border-border group-hover:border-foreground/30')}>
      {on && <span className="size-2 rounded-full bg-brand" />}
    </span>
  ) : (
    <span className={cn('flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-2 transition-colors', on ? 'border-brand bg-brand text-brand-foreground' : 'border-border group-hover:border-foreground/30')}>
      {on && <Check className="size-3" strokeWidth={3} aria-hidden />}
    </span>
  )
  return (
    <button
      type="button"
      role={mode === 'single' ? 'radio' : 'checkbox'}
      aria-checked={on}
      onClick={onClick}
      className={cn(
        'group flex items-center gap-3 rounded-xl border text-left transition-[border-color,background-color,box-shadow] duration-150',
        compact ? 'px-3.5 py-3' : 'p-4',
        on ? 'border-brand bg-brand/5 shadow-[0_0_0_1px_hsl(var(--brand))]' : 'border-border bg-card hover:border-foreground/25',
        on ? IDP_CHOICE_ON : IDP_CHOICE_OFF, IDP_FOCUS,
      )}
    >
      {stack ? (
        <span className="flex w-full flex-col gap-3">
          <span className="flex items-start justify-between">{mark}{control}</span>
          <span className="block text-sm font-medium leading-snug text-foreground">{label}</span>
        </span>
      ) : (
        <>
          {mark}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">{label}</span>
            {detail && <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>}
          </span>
          {control}
        </>
      )}
    </button>
  )
}

/** The token key with Copy. Shown on screen by assumption (spec, open question 1). */
export function TokenKey() {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard?.writeText(TOKEN_KEY)
    onboardingActions.copyToken()
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <code className="flex h-10 flex-1 items-center rounded-lg border bg-secondary/50 px-3 font-mono text-sm tracking-wider text-foreground idp:rounded-md idp:bg-muted">{TOKEN_KEY}</code>
        <Button variant="outline" onClick={copy} aria-label="Copy token key">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground idp:text-text-tertiary">Anyone with this key can ask to enroll a PC. Nothing gets in until you approve it.</p>
    </div>
  )
}

/** What the person sees on the PC once the agent is installed: a window asking for the token key. */
export function AgentWindow({ state }: { state: 'token' | 'waiting' | 'connected' }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm" aria-label="The miniOrange agent on the PC">
      <div className="flex items-center gap-2 border-b bg-secondary/60 px-3 py-2">
        <span className="flex size-5 items-center justify-center rounded bg-brand text-brand-foreground"><ShieldHalf className="size-3" /></span>
        <span className="text-xs font-medium text-foreground">miniOrange Agent</span>
        <span className="ml-auto text-xs text-muted-foreground">On the PC</span>
      </div>
      <div className="space-y-3 p-4">
        {state === 'token' && (
          <>
            <p className="text-sm font-medium text-foreground">Connect this PC to your organization</p>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Token key</p>
              <div className="flex h-9 items-center rounded-md border px-2.5 font-mono text-xs text-muted-foreground">MOAG-____-____-____</div>
            </div>
            <div className="flex justify-end"><span className="rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground">Connect</span></div>
          </>
        )}
        {state === 'waiting' && (
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-foreground"><StatusDot className="bg-warning-500" />Waiting for your admin</p>
            <p className="text-xs text-muted-foreground">Your request was sent. This PC is protected once an admin approves it.</p>
          </>
        )}
        {state === 'connected' && (
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-foreground"><StatusDot className="bg-success-500" />Connected</p>
            <p className="text-xs text-muted-foreground">This PC is managed by Acme. You can close this window.</p>
          </>
        )}
      </div>
    </div>
  )
}

/** Prototype-only control, dashed so it never reads as product UI. */
export function SimulateButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg border border-dashed border-muted-foreground/40 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground idp:rounded-md idp:text-[13px]"
    >
      <FlaskConical className="size-3.5" />Prototype: {children}
    </button>
  )
}

/** One enrollment request: the PC, who asked, when, and Approve / Reject while it waits. */
export function RequestRow({ r }: { r: EnrollRequest }) {
  const idp = useIsIdp()
  const st = requestStatus(r)
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-3.5 idp:min-h-13 idp:py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground"><Monitor className="size-4" /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{r.device}</p>
        <p className="truncate text-xs text-muted-foreground idp:text-[13px] idp:text-text-tertiary">{r.os} · {r.user}</p>
        <p className="text-xs text-muted-foreground idp:text-[13px] idp:text-text-tertiary">Asked {formatDateTime(r.at)}</p>
      </div>
      {r.status === 'pending' ? (
        <div className="flex items-center gap-2">
          <Button variant={idp ? 'ghost' : 'outline'} size="sm" onClick={() => onboardingActions.reject(r.id)}>Reject</Button>
          {/* Under IDP the page keeps one solid button, so Approve is the outline one. */}
          <Button variant={idp ? 'outline' : 'default'} size="sm" onClick={() => onboardingActions.approve(r.id)}>Approve</Button>
        </div>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><StatusDot className={st.dot} />{st.label}</span>
      )}
    </div>
  )
}
