// First sign-in, both options: four short questions, one per screen, skippable.
// One framed card on a soft page (like the ad-v2 sign-in): questions on the
// left, an inset picture panel on the right. Back and Continue sit in a footer
// pinned to the bottom of the question column, so they never move between
// questions and the cursor can stay put.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, FileLock2, Laptop, MonitorSmartphone, ShieldHalf } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { OsLogo } from '@/components/common'
import { ChoiceTile } from '@/components/onboarding/parts'
import { WelcomeVisual } from '@/components/onboarding/WelcomeVisual'
import { PRIORITY_ICON } from '@/components/onboarding/meta'
import { cn } from '@/lib/utils'
import { PLATFORMS, type Platform } from '@/lib/gettingStarted'
import { useOnboardingVariant } from '@/lib/designVariant'
import { useGettingStarted } from '@/lib/useGettingStarted'
import { onboardingActions, useOnboarding } from '@/lib/useOnboarding'
import { DLP_PLATFORMS, FLEET, PROTECT, firstPlatform, prioritiesFor, type Answers, type Fleet, type Priority, type Protect } from '@/lib/onboarding'

const PROTECT_ICON = { dlp: FileLock2, mdm: MonitorSmartphone } as const
const FLEET_HINT: Record<Fleet, string> = { small: 'Install the agent PC by PC', medium: 'We’ll add a bulk install package', large: 'Bulk install through Intune or GPO' }
/** Fleet size drawn as a count of laptops: one, a few, a grid. */
function FleetMark({ size, on }: { size: Fleet; on: boolean }) {
  const tone = on ? 'bg-brand/10 text-brand' : 'bg-secondary text-muted-foreground'
  return (
    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors', tone)} aria-hidden>
      {size === 'small' && <Laptop className="size-5" />}
      {size === 'medium' && (
        <span className="flex items-end -space-x-1"><Laptop className="size-3.5 opacity-60" /><Laptop className="size-4" /><Laptop className="size-3.5 opacity-60" /></span>
      )}
      {size === 'large' && (
        <span className="grid grid-cols-3 gap-[3px]">{Array.from({ length: 9 }, (_, i) => <span key={i} className="size-[5px] rounded-[1.5px] bg-current" />)}</span>
      )}
    </span>
  )
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function Welcome() {
  const navigate = useNavigate()
  const [variant] = useOnboardingVariant()
  const saved = useOnboarding().answers
  const { setPlatforms } = useGettingStarted()
  const [step, setStep] = useState(0)
  const [a, setA] = useState<Answers>(saved)

  const questions = [
    { title: 'What do you want to do first?', pick: 'Pick any', ok: a.protect.length > 0 },
    { title: 'Which devices will you manage?', pick: 'Pick any', ok: a.platforms.length > 0 },
    { title: 'How many devices, roughly?', pick: 'Pick one', ok: a.fleet !== null },
    { title: 'What matters most right now?', pick: 'Pick any, or skip', ok: true },
  ]
  const q = questions[step]
  const last = step === questions.length - 1

  const done = () => {
    onboardingActions.answer(a)
    setPlatforms(a.platforms)
    navigate(variant === 'a' ? '/welcome/setup' : `/devices/enroll?platform=${firstPlatform(a)}&from=welcome`, { replace: true })
  }
  const skipAll = () => { onboardingActions.skip(); navigate('/home', { replace: true }) }
  const next = () => (last ? done() : setStep(step + 1))

  const dlpWithoutAgent = a.protect.includes('dlp') && a.platforms.length > 0 && !a.platforms.some((p) => DLP_PLATFORMS.includes(p))

  return (
    <div className="flex min-h-svh items-center justify-center bg-secondary/60 p-4 lg:p-6">
     <div className="grid h-[min(760px,calc(100svh-3rem))] w-full max-w-6xl overflow-hidden rounded-3xl border bg-card shadow-sm lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:p-3">
      <section className="flex min-h-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-6 lg:px-8">
          <Link to="/home" className="flex items-center gap-2" aria-label="miniOrange Endpoint Defence">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-foreground"><ShieldHalf className="size-4" /></span>
            <span className="text-sm font-semibold text-foreground">miniOrange</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={skipAll}>Skip setup</Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 lg:px-8">
          <div className="mx-auto w-full max-w-md pt-6 lg:pt-10">
            <div className="mb-8 flex gap-1.5" aria-label={`Question ${step + 1} of ${questions.length}`}>
              {questions.map((_, i) => (
                <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors duration-300', i <= step ? 'bg-brand' : 'bg-border')} />
              ))}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground idp:font-bold">{q.title}</h1>
            <p className="mb-6 mt-1 text-sm text-muted-foreground idp:text-text-tertiary">{q.pick}</p>

            {step === 0 && (
              <div className="grid gap-3" role="group" aria-label={q.title}>
                {PROTECT.map((p) => (
                  <ChoiceTile key={p.id} icon={PROTECT_ICON[p.id]} label={p.label} detail={p.detail}
                    on={a.protect.includes(p.id)} onClick={() => setA({ ...a, protect: toggle<Protect>(a.protect, p.id) })} />
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3" role="group" aria-label={q.title}>
                  {PLATFORMS.map((p) => (
                    <ChoiceTile key={p.id} compact label={p.label} media={<OsLogo platform={p.id} className="size-6" />}
                      on={a.platforms.includes(p.id)} onClick={() => setA({ ...a, platforms: toggle<Platform>(a.platforms, p.id) })} />
                  ))}
                </div>
                {dlpWithoutAgent && <p className="text-sm text-muted-foreground">Data protection runs on Windows and Mac. Add one to use it.</p>}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3" role="radiogroup" aria-label={q.title}>
                {FLEET.map((f) => (
                  <ChoiceTile key={f.id} mode="single" compact label={f.label} detail={FLEET_HINT[f.id]} media={<FleetMark size={f.id} on={a.fleet === f.id} />}
                    on={a.fleet === f.id} onClick={() => setA({ ...a, fleet: f.id })} />
                ))}
              </div>
            )}

            {step === 3 && (
              <div className="grid grid-cols-2 gap-3" role="group" aria-label={q.title}>
                {prioritiesFor(a.protect).map((p) => (
                  <ChoiceTile key={p.id} stack compact label={p.label} icon={PRIORITY_ICON[p.id]}
                    on={a.priorities.includes(p.id)} onClick={() => setA({ ...a, priorities: toggle<Priority>(a.priorities, p.id) })} />
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="shrink-0 px-6 py-5 lg:px-8">
          <div className="mx-auto flex w-full max-w-md items-center">
            <Button variant="ghost" onClick={() => setStep(step - 1)} className={cn(step === 0 && 'invisible')}><ArrowLeft className="size-4" />Back</Button>
            <span className="mx-auto text-xs tabular-nums text-muted-foreground">{step + 1} of {questions.length}</span>
            <Button disabled={!q.ok} onClick={next} className="min-w-36">
              {last ? (variant === 'a' ? 'Start setup' : 'Go to my console') : 'Continue'}<ArrowRight className="size-4" />
            </Button>
          </div>
        </footer>
      </section>

      <aside className="hidden min-h-0 lg:block">
        <WelcomeVisual answers={a} step={step} />
      </aside>
     </div>
    </div>
  )
}
