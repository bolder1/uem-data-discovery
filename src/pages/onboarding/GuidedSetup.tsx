// Option A: guided setup, tour-like. One step per screen, each asking before it
// goes on, until the first PC is approved. Ends at the first real task (a
// starter policy) instead of a dashboard full of dashes.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Download, Monitor } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusDot, Stepper } from '@/components/common'
import { cn } from '@/lib/utils'
import { useIsIdp } from '@/lib/look'
import { IDP_CHOICE_OFF, IDP_CHOICE_ON, IDP_FOCUS } from '@/components/ui/look'
import { AgentWindow, OnboardingFrame, RequestRow, SimulateButton, TokenKey } from '@/components/onboarding/parts'
import { PLATFORMS } from '@/lib/gettingStarted'
import { policyTemplates } from '@/data/policyCatalog'
import { onboardingActions, useOnboarding } from '@/lib/useOnboarding'
import { approvedDevices, pendingRequests, stage, suggestedTemplates, type Stage } from '@/lib/onboarding'

const STEPS = [
  { key: 'agent', label: 'Get the agent' },
  { key: 'install', label: 'Install it' },
  { key: 'connect', label: 'Connect the PC' },
  { key: 'approve', label: 'Approve' },
  { key: 'done', label: 'Done' },
]
const STEP_FOR: Record<Stage, number> = { agent: 0, token: 1, approve: 3, done: 4 }

function Numbered({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold tabular-nums text-muted-foreground idp:bg-gray-500 idp:text-white idp:text-[13px] idp:font-medium">{i + 1}</span>
          <p className="pt-0.5 text-sm text-foreground">{s}</p>
        </li>
      ))}
    </ol>
  )
}

/** `initialStep` opens a given step (tests only; the route passes nothing, so the step follows the state). */
export function GuidedSetup({ initialStep }: { initialStep?: number } = {}) {
  const navigate = useNavigate()
  const idp = useIsIdp()
  const s = useOnboarding()
  const st = stage(s)
  const [step, setStep] = useState(initialStep ?? STEP_FOR[st])

  // The PC moves the flow on by itself: a request arriving, or the admin approving it.
  useEffect(() => {
    if (st === 'approve' && step < 3) setStep(3)
    if (st === 'done' && step < 4) setStep(4)
  }, [st, step])

  const later = () => navigate('/home')
  const leave = (to: string) => { onboardingActions.finish(); navigate(to) }

  const pending = pendingRequests(s)
  const first = approvedDevices(s)[0]
  const templates = suggestedTemplates(s.answers).map((id) => policyTemplates.find((t) => t.id === id)!).filter(Boolean)
  const picked = policyTemplates.find((t) => t.id === s.template)
  const others = PLATFORMS.filter((p) => p.id !== 'windows' && s.answers.platforms.includes(p.id))
  const bulk = s.answers.fleet && s.answers.fleet !== 'small'

  const footer = (next: { label: string; disabled?: boolean; variant?: 'default' | 'outline'; onClick: () => void } | null) => (
    <div className="flex items-center gap-2 border-t pt-5">
      {step > 0 && step < 4 && <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" />Back</Button>}
      <div className="ml-auto flex items-center gap-2">
        {step < 4 && <Button variant="ghost" onClick={later}>I’ll do this later</Button>}
        {next && <Button variant={next.variant ?? 'default'} disabled={next.disabled} onClick={next.onClick}>{next.label}</Button>}
      </div>
    </div>
  )

  return (
    <OnboardingFrame wide aside={<span className="text-sm text-muted-foreground">Setting up your first Windows PC</span>}>
      <div className="space-y-8">
        <Stepper steps={STEPS} current={step} onStepClick={(i) => i <= STEP_FOR[st] + (st === 'token' ? 1 : 0) && setStep(i)} />

        {step === 0 && (
          <Card className="gap-6 p-6">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Get the miniOrange agent</h1>
              <p className="text-sm text-muted-foreground idp:text-text-tertiary">Every Windows PC needs it. Without the agent a PC can’t report in or be protected.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-3">
              {[
                ['Sees the PC', 'Hardware, apps and health, updated every few minutes.'],
                ['Protects data', 'Notices USB drives, uploads, printing and email as they happen.'],
                ['Applies policies', 'Your rules reach the PC as soon as you approve it.'],
              ].map(([t, d]) => (
                <li key={t} className="rounded-lg border p-4">
                  <p className="text-sm font-medium">{t}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant={s.agentDownloaded ? 'outline' : 'default'} onClick={onboardingActions.download}>
                <Download className="size-4" />{s.agentDownloaded ? 'Download again' : 'Download for Windows (.msi)'}
              </Button>
              {s.agentDownloaded && <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><StatusDot className="bg-success-500 idp:bg-brand" />Downloaded</span>}
            </div>
            {bulk && (
              <p className="text-sm text-muted-foreground">Rolling out to many PCs? After this first one, use the install package in Settings › Agent deployment.</p>
            )}
            {/* Under IDP the step keeps one solid button: Download until it's done, then Continue. */}
            {footer({ label: 'Continue', disabled: !s.agentDownloaded, variant: idp && !s.agentDownloaded ? 'outline' : 'default', onClick: () => setStep(1) })}
          </Card>
        )}

        {step === 1 && (
          <Card className="gap-6 p-6">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Install it on one PC</h1>
              <p className="text-sm text-muted-foreground idp:text-text-tertiary">Start with your own PC. It’s the quickest way to see everything work.</p>
            </div>
            <div className="grid gap-8 md:grid-cols-[1fr_18rem]">
              <Numbered items={[
                'Open the file you downloaded on the PC you want to protect first.',
                'Allow the change when Windows asks. Installing needs admin rights on the PC.',
                'The agent opens by itself and asks for a token key. Keep it open.',
              ]} />
              <AgentWindow state="token" />
            </div>
            {footer({ label: 'The agent is asking for a key', onClick: () => setStep(2) })}
          </Card>
        )}

        {step === 2 && (
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <Card className="gap-6 p-6">
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Connect the PC with your token key</h1>
                <p className="text-sm text-muted-foreground idp:text-text-tertiary">Paste this key into the agent and select Connect. The PC then asks you to approve it.</p>
              </div>
              <TokenKey />
              <div className="rounded-lg border border-dashed p-4">
                <p className="flex items-center gap-2 text-sm font-medium"><StatusDot className="animate-pulse bg-warning-500" />Waiting for the PC to connect…</p>
                <p className="mt-1 text-sm text-muted-foreground">Its request appears here within a minute of selecting Connect.</p>
                <div className="mt-3"><SimulateButton onClick={onboardingActions.simulateRequest}>the PC enters the key</SimulateButton></div>
              </div>
              {footer(null)}
            </Card>

            <Card className="gap-4 p-5">
              <div>
                <h2 className="text-sm font-semibold">While you wait</h2>
                <p className="text-sm text-muted-foreground">Optional. None of these hold anything up.</p>
              </div>
              {templates.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Pick a starter policy</p>
                  {templates.map((t) => (
                    <button key={t.id} type="button" aria-pressed={s.template === t.id}
                      onClick={() => onboardingActions.chooseTemplate(s.template === t.id ? null : t.id)}
                      className={cn('w-full rounded-lg border p-3 text-left transition-colors', s.template === t.id ? 'border-brand/40 bg-brand/5' : 'hover:bg-secondary/60', s.template === t.id ? IDP_CHOICE_ON : IDP_CHOICE_OFF, IDP_FOCUS)}>
                      <span className="block text-sm font-medium">{t.label}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{t.summary}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="space-y-1 border-t pt-4">
                <p className="text-sm font-medium">Invite another admin</p>
                <p className="text-sm text-muted-foreground">Someone to approve PCs when you’re away.</p>
                <Link to="/settings/admins" className="text-sm font-medium text-brand hover:underline">Go to Admins and roles</Link>
              </div>
              {others.length > 0 && (
                <div className="space-y-1 border-t pt-4">
                  <p className="text-sm font-medium">Next platforms</p>
                  <p className="text-sm text-muted-foreground">{others.map((p) => p.label).join(', ')}: you can add them right after this PC.</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {step === 3 && (
          <Card className="gap-6 p-6">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Approve the PC</h1>
              <p className="text-sm text-muted-foreground idp:text-text-tertiary">Approve only PCs you recognise. Requests also reach you by email and in notifications.</p>
            </div>
            <div className="grid gap-8 md:grid-cols-[1fr_18rem]">
              <Card className="gap-0 divide-y self-start py-0">
                {pending.length ? pending.map((r) => <RequestRow key={r.id} r={r} />) : (
                  <p className="px-5 py-4 text-sm text-muted-foreground">No requests waiting.</p>
                )}
              </Card>
              <AgentWindow state="waiting" />
            </div>
            {footer(null)}
          </Card>
        )}

        {step === 4 && first && (
          <Card className="gap-6 p-6">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="size-10 shrink-0 text-success-600" aria-hidden />
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight idp:font-bold">{first.device} is protected</h1>
                <p className="text-sm text-muted-foreground idp:text-text-tertiary">Your first PC is in. It shows in Devices and reports in every few minutes.</p>
              </div>
            </div>
            <div className="grid gap-8 md:grid-cols-[1fr_18rem]">
              <div className="space-y-3">
                <p className="text-sm font-medium">What happens now</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><Monitor className="mt-0.5 size-4 shrink-0" />Hardware, apps and health appear in Devices within a few minutes.</li>
                  <li className="flex gap-2"><Monitor className="mt-0.5 size-4 shrink-0" />No rules apply yet. A PC follows only the policies you create.</li>
                </ul>
              </div>
              <AgentWindow state="connected" />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-5">
              <Button variant="ghost" onClick={() => leave('/home')}>Go to dashboard</Button>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {others.length > 0 && (
                  <Button variant="outline" onClick={() => leave(`/devices/enroll?platform=${others[0].id}`)}>Add {others[0].label}</Button>
                )}
                <Button onClick={() => leave(picked ? `/policies/new?template=${picked.id}` : '/policies/new')}>
                  {picked ? `Review “${picked.label}”` : 'Create your first policy'}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </OnboardingFrame>
  )
}
