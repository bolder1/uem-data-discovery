// UEM revamp → Policies → Create policy (journey J2: "block USB storage for
// Finance laptops"). One flow for any rule, whatever old product it came from:
// pick what it does → settings → who it reaches → review. Kinds with a mature
// editor already (Windows, Apple, scans) open that editor instead.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, ExternalLink, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Callout, ChangeList, Note, PageHeader, Stepper } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { cn } from '@/lib/utils'
import { useIsIdp } from '@/lib/look'
import { fieldOf, savedDescription, stepFlow, stepIssue, type StepField, type StepFlowAction } from '@/lib/policySteps'
import { addPolicy, policyTypes, useAllPolicies } from '@/lib/allPolicies'
import {
  ALL_DEVICES, ALL_USERS, contentTypes, deviceTargets, modeOptions, peopleTargets, policyKinds, policyTemplates,
  type PolicyKind, type PolicyTemplate, type RuleMode,
} from '@/data/policyCatalog'

const steps = [
  { key: 'kind', label: 'What it does' },
  { key: 'settings', label: 'Settings' },
  { key: 'assign', label: 'Assign' },
  { key: 'review', label: 'Review' },
]

/* ── step 1: catalog ─────────────────────────────────────── */

function KindPicker({ value, onPick }: { value?: PolicyKind; onPick: (k: PolicyKind) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const match = (k: PolicyKind) => !q || `${k.label} ${k.summary} ${k.type} ${k.keywords} ${k.platforms.join(' ')}`.toLowerCase().includes(q)
  const groups = policyTypes.map((t) => ({ type: t, kinds: policyKinds.filter((k) => k.type === t && match(k)) })).filter((g) => g.kinds.length)

  return (
    <div className="space-y-5">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a policy, e.g. USB, clipboard, Google Drive" aria-label="Find a policy type" className="h-10 pl-9" />
      </div>
      {groups.map((g) => (
        <section key={g.type} className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">{g.type}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {g.kinds.map((k) => {
              const selected = value?.id === k.id
              const body = (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-foreground">{k.label}</p>
                    {k.editorTo && <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-label="Opens its own editor" />}
                    {k.soon && <span className="rounded border px-1 text-3xs font-medium uppercase text-muted-foreground">Soon</span>}
                    {selected && <Check className="size-4 shrink-0 text-brand" />}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{k.summary}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{k.platforms.join(' · ')}</p>
                </>
              )
              const cls = cn(
                'block rounded-xl border bg-card p-4 text-left transition-colors',
                selected ? 'border-brand/40 bg-brand/5' : 'hover:border-foreground/20',
                k.soon && 'cursor-not-allowed opacity-60 hover:border-border',
              )
              return k.editorTo ? (
                <Link key={k.id} to={k.editorTo} className={cls}>{body}</Link>
              ) : (
                <button key={k.id} type="button" disabled={k.soon} aria-pressed={selected} onClick={() => onPick(k)} className={cls}>{body}</button>
              )
            })}
          </div>
        </section>
      ))}
      {!groups.length && <p className="text-sm text-muted-foreground">No policy types match “{query}”.</p>}
    </div>
  )
}

/* ── step 1, other way in: templates ─────────────────────── */

function TemplatePicker({ onPick }: { onPick: (t: PolicyTemplate) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {policyTemplates.map((t) => {
        const k = policyKinds.find((x) => x.id === t.kind)!
        return (
          <button key={t.id} type="button" onClick={() => onPick(t)}
            className="flex flex-col rounded-xl border bg-card p-4 text-left transition-colors hover:border-foreground/20">
            <p className="font-medium text-foreground">{t.label}</p>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{t.summary}</p>
            <p className="mt-3 text-xs text-muted-foreground">{k.type} · {t.mode} · {t.source}</p>
          </button>
        )
      })}
    </div>
  )
}

/* ── steps 2–4 ───────────────────────────────────────────── */

function TargetList({ title, options, picked, taken = [], onToggle, disabled }: {
  title: string; options: { name: string; size: number }[]; picked: string[]; taken?: string[]; onToggle: (n: string) => void; disabled?: boolean
}) {
  return (
    <fieldset disabled={disabled} className={cn('space-y-2', disabled && 'opacity-50')}>
      <legend className="pb-1 text-sm font-medium">{title}</legend>
      {options.map((o) => (
        // A group picked on the other side can't be picked here too.
        <label key={o.name} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2 text-sm', taken.includes(o.name) && 'opacity-50')}>
          <Checkbox checked={picked.includes(o.name)} disabled={taken.includes(o.name)} onCheckedChange={() => onToggle(o.name)} />
          <span className="flex-1">{o.name}</span>
          <span className="tabular-nums text-muted-foreground">{o.size}</span>
        </label>
      ))}
    </fieldset>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  )
}

/** The footer's buttons: Cancel, then Back and Continue (or Create policy on the last step). */
export function StepActions({ step, ready, onBack, onNext, onCreate }: {
  step: number; ready: boolean; onBack: () => void; onNext: () => void; onCreate: () => void
}) {
  const idp = useIsIdp()
  // IDP look: Back is ghost, Next is never greyed out (an unfinished step says why under its question).
  if (idp) return (
    <>
      <Button variant="ghost" asChild><Link to="/policies">Cancel</Link></Button>
      <div className="ml-auto flex items-center gap-2">
        {step > 0 && <Button variant="ghost" onClick={onBack}>Back</Button>}
        {step < steps.length - 1
          ? <Button onClick={onNext}>Next</Button>
          : <Button onClick={onCreate}><Check className="size-4" />Create policy</Button>}
      </div>
    </>
  )
  return (
    <>
      <Button variant="ghost" asChild><Link to="/policies">Cancel</Link></Button>
      <div className="ml-auto flex items-center gap-2">
        {step > 0 && <Button variant="outline" onClick={onBack}>Back</Button>}
        {step < steps.length - 1 ? (
          <Button disabled={!ready} onClick={onNext}>Continue<ArrowRight className="size-4" /></Button>
        ) : (
          <Button onClick={onCreate}>Create policy</Button>
        )}
      </div>
    </>
  )
}

export function CreatePolicy() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [kind, setKind] = useState<PolicyKind>()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [mode, setMode] = useState<RuleMode>('Monitor')
  const [matches, setMatches] = useState<string[]>([])
  const [exception, setException] = useState(true)
  const [all, setAll] = useState(false)
  const [include, setInclude] = useState<string[]>([])
  const [exclude, setExclude] = useState<string[]>([])

  const people = kind?.targets === 'people'
  const targets = people ? peopleTargets : deviceTargets
  const unit = people ? 'people' : 'devices'
  const reach = useMemo(() => {
    const size = (list: string[]) => list.reduce((n, t) => n + (targets.find((o) => o.name === t)?.size ?? 0), 0)
    // Overlaps aren't known in the prototype, so this is an upper bound.
    return Math.max(0, (all ? (people ? ALL_USERS : ALL_DEVICES) : size(include)) - size(exclude))
  }, [all, include, exclude, targets, people])

  const toggle = (list: string[], set: (v: string[]) => void) => (n: string) =>
    set(list.includes(n) ? list.filter((x) => x !== n) : [...list, n])

  // IDP look: Next always works; on an unfinished step it stays put and the reason shows under the question.
  const idp = useIsIdp()
  const [flow, setFlow] = useState({ tried: false, attempt: 0 })
  const move = (a: StepFlowAction) => {
    const s = stepFlow({ step, ...flow }, a)
    setStep(s.step); setFlow({ tried: s.tried, attempt: s.attempt })
    if (idp && s.step !== step) document.querySelector('main')?.scrollTo({ top: 0 })
  }
  const goTo = (n: number) => move({ type: 'goTo', step: n })

  // Two ways in on step 1: a template (everything filled in) or choosing what it does.
  const [startWith, setStartWith] = useState<'template' | 'kind'>('template')
  const fromTemplate = (t: PolicyTemplate) => {
    const k = policyKinds.find((x) => x.id === t.kind)!
    setKind(k); setName(t.label); setDescription(t.summary); setMode(t.mode); setMatches(t.matches ?? [])
    setAll(t.targets.length === 0); setInclude(t.targets); setExclude([])
    if (idp) goTo(1); else setStep(1) // straight to settings, to check what the template chose
  }

  // Arriving with ?template= (from onboarding's starter policy) opens that template once.
  const [params] = useSearchParams()
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current) return
    opened.current = true
    const t = policyTemplates.find((x) => x.id === params.get('template'))
    if (t) fromTemplate(t)
  })

  const pick = (k: PolicyKind) => {
    setKind(k)
    if (!name || policyKinds.some((p) => p.label === name)) setName(k.label)
    setInclude([]); setExclude([])
  }

  // The same control already reaching the same groups: say so before it's created.
  const existing = useAllPolicies()
  const overlaps = kind
    ? existing.filter((p) => p.enabled && p.kind === kind.id &&
        (all || p.assignedTo.some((t) => t.startsWith('All ') || include.includes(t))))
    : []

  const ready = [!!kind, name.trim().length > 0, all || include.length > 0, true][step]

  const draft = { kind: kind?.id, name, all, include }
  const next = () => (idp ? move({ type: 'next', draft }) : setStep(step + 1))
  const reason = idp && flow.tried ? stepIssue(step, draft) : null
  const reasonFor = (f: StepField) =>
    reason && fieldOf(step) === f
      ? <p key={flow.attempt} id="step-reason" role="alert" className="text-sm font-medium text-danger-700">{reason}</p>
      : null
  const describedBy = (f: StepField) => (reason && fieldOf(step) === f ? 'step-reason' : undefined)

  // A failed Next brings its reason into view and puts focus on the field that needs it.
  useEffect(() => {
    if (!flow.attempt) return
    document.getElementById('step-reason')?.scrollIntoView({ block: 'center' })
    const field = fieldOf(step)
    const target = field === 'name' ? '#p-name' : field === 'assign' ? '#p-all' : '[role=tablist] [aria-selected=true]'
    document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true })
  }, [flow.attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  const create = () => {
    if (!kind) return
    const id = `new-${Date.now().toString(36)}`
    addPolicy({
      id, kind: kind.id, name: name.trim(), description: savedDescription(description, kind.summary).text, type: kind.type, platforms: kind.platforms,
      assignedTo: all ? [people ? 'All users' : 'All devices'] : include, enabled: true,
      updatedAt: new Date().toISOString(), updatedBy: 'gautam',
    })
    navigate(`/policies?created=${id}`)
  }

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        breadcrumb={[{ label: 'Policies', to: '/policies' }, { label: 'Create policy' }]}
        title="Create policy"
        description="One flow for device, data, web and cloud rules."
      />
      {idp
        ? <Stepper steps={steps} current={step} onStepClick={goTo} />
        : <Card className="px-6 py-4"><Stepper steps={steps} current={step} onStepClick={setStep} /></Card>}

      {step === 0 && (
        <div className="space-y-5">
          <div role="tablist" aria-label="Start from" className="inline-flex rounded-lg border bg-card p-0.5">
            {([['template', 'From a template'], ['kind', 'Choose what it does']] as const).map(([v, l]) => (
              <button key={v} role="tab" aria-selected={startWith === v} onClick={() => setStartWith(v)}
                className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', startWith === v ? 'bg-brand/10 font-medium text-brand' : 'text-muted-foreground hover:text-foreground')}>
                {l}
              </button>
            ))}
          </div>
          {reasonFor('kind')}
          {startWith === 'template' ? <TemplatePicker onPick={fromTemplate} /> : <KindPicker value={kind} onPick={pick} />}
        </div>
      )}

      {step === 1 && kind && (
        <Card className="max-w-3xl gap-6 p-6">
          <div className="space-y-2">
            <Label htmlFor="p-name">Name</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-invalid={describedBy('name') ? true : undefined} aria-describedby={describedBy('name')} />
            {reasonFor('name')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-desc">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder={kind.summary} />
          </div>
          <fieldset className="space-y-2">
            <legend className="pb-1 text-sm font-medium">When it happens</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {modeOptions.map((m) => (
                <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}
                  className={cn('rounded-xl border p-3 text-left transition-colors', mode === m.value ? 'border-brand/40 bg-brand/5' : 'hover:border-foreground/20')}>
                  <p className="text-sm font-medium">{m.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{m.note}</p>
                </button>
              ))}
            </div>
          </fieldset>
          {kind.contentAware && (
            <fieldset className="space-y-2">
              <legend className="pb-1 text-sm font-medium">Only when the content matches</legend>
              <p className="text-xs text-muted-foreground">Leave all unticked to apply to everything. Uses the shared classifiers.</p>
              <div className="flex flex-wrap gap-2">
                {contentTypes.map((c) => (
                  <label key={c} className={cn('flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm', matches.includes(c) && 'border-brand/40 bg-brand/5')}>
                    <Checkbox checked={matches.includes(c)} onCheckedChange={() => toggle(matches, setMatches)(c)} />{c}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {kind.exception && (
            <div className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3">
              <Label htmlFor="p-exc" className="font-normal">{kind.exception}</Label>
              <Switch id="p-exc" checked={exception} onCheckedChange={setException} />
            </div>
          )}
        </Card>
      )}

      {step === 2 && kind && (
        <Card className="max-w-3xl gap-6 p-6">
          <div className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3">
            <Label htmlFor="p-all" className="font-normal">{people ? 'All users' : 'All devices'} <span className="text-muted-foreground">({people ? ALL_USERS : ALL_DEVICES})</span></Label>
            <Switch id="p-all" checked={all} onCheckedChange={setAll} aria-describedby={describedBy('assign')} />
          </div>
          {reasonFor('assign')}
          <div className="grid gap-6 sm:grid-cols-2">
            <TargetList title={people ? 'Include user groups' : 'Include device groups'} options={targets} picked={include} taken={exclude} onToggle={toggle(include, setInclude)} disabled={all} />
            <TargetList title="Exclude" options={targets} picked={exclude} taken={all ? [] : include} onToggle={toggle(exclude, setExclude)} />
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Reaches up to <span className="font-medium tabular-nums text-foreground">{reach}</span> {unit}
            {kind.platforms.length && !people ? ` on ${kind.platforms.join(' and ')}` : ''}.
          </p>
        </Card>
      )}

      {step === 3 && kind && idp && (
        <div className="max-w-3xl space-y-5">
          <ChangeList sections={[
            { title: 'What it does', rows: [{ label: 'Type', value: `${kind.label} · ${kind.type}` }] },
            { title: 'Settings', rows: [
              { label: 'Name', value: name },
              { label: 'Description', value: savedDescription(description, kind.summary).isDefault
                ? <>{kind.summary} <span className="text-muted-foreground">(default)</span></>
                : description.trim() },
              { label: 'When it happens', value: `${mode}${mode === 'Monitor' ? ' — nothing is stopped yet' : ''}` },
              ...(kind.contentAware ? [{ label: 'Content', value: matches.length ? matches.join(', ') : 'Any content' }] : []),
              ...(kind.exception ? [{ label: 'Exception', value: exception ? kind.exception : '' }] : []),
            ] },
            { title: 'Assign', rows: [
              { label: 'Assigned to', value: all ? (people ? 'All users' : 'All devices') : include.join(', ') },
              { label: 'Excluded', value: exclude.join(', ') },
              { label: 'Reach', value: `Up to ${reach} ${unit}` },
            ] },
          ]} />
          {overlaps.length > 0 && (
            <Note title={`Overlaps with ${overlaps.length === 1 ? '1 policy' : `${overlaps.length} policies`} for the same control`}>
              <ul className="space-y-0.5">
                {overlaps.map((p) => <li key={p.id}>{p.name} · {p.assignedTo.join(', ')}</li>)}
              </ul>
              <p className="text-xs">Where they disagree, the stricter setting wins.</p>
            </Note>
          )}
          {mode !== 'Monitor' && (
            <Callout tone="notice">
              {mode === 'Block' ? 'Blocking' : 'Warning'} starts on the next check-in. To see the impact first, go back and choose Monitor.
            </Callout>
          )}
        </div>
      )}

      {step === 3 && kind && !idp && (
        <Card className="max-w-3xl p-6">
          <dl className="divide-y">
            <Row label="Type">{kind.label} · {kind.type}</Row>
            <Row label="Name">{name}</Row>
            <Row label="When it happens">{mode}{mode === 'Monitor' ? ' — nothing is stopped yet' : ''}</Row>
            {kind.contentAware && <Row label="Content">{matches.length ? matches.join(', ') : 'Any content'}</Row>}
            {kind.exception && <Row label="Exception">{exception ? kind.exception : 'None'}</Row>}
            <Row label="Assigned to">{all ? (people ? 'All users' : 'All devices') : include.join(', ')}</Row>
            {exclude.length > 0 && <Row label="Excluded">{exclude.join(', ')}</Row>}
            <Row label="Reach">Up to {reach} {unit}</Row>
          </dl>
          {overlaps.length > 0 && (
            <div className="mt-4 rounded-lg border px-4 py-3 text-sm">
              <p className="font-medium">Overlaps with {overlaps.length === 1 ? '1 policy' : `${overlaps.length} policies`} for the same control</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {overlaps.map((p) => <li key={p.id}>{p.name} · {p.assignedTo.join(', ')}</li>)}
              </ul>
              <p className="mt-1 text-xs text-muted-foreground">Where they disagree, the stricter setting wins.</p>
            </div>
          )}
          {mode !== 'Monitor' && (
            <p className="mt-4 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-900">
              {mode === 'Block' ? 'Blocking' : 'Warning'} starts on the next check-in. To see the impact first, go back and choose Monitor.
            </p>
          )}
        </Card>
      )}

      <PageFooter>
        <StepActions step={step} ready={ready} onBack={() => (idp ? goTo(step - 1) : setStep(step - 1))} onNext={next} onCreate={create} />
      </PageFooter>
    </div>
  )
}
