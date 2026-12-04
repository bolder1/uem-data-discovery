// Create a Windows Management Policy: Basics → What to manage → Configure
// (one sub-step per chosen category) → Assign → Review & save.
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DiscardDraftDialog, PageHeader, Stepper } from '@/components/common'
import { CategoryEditor } from '@/components/windowsPolicy/CategoryEditor'
import { ManagedSummary } from '@/components/windowsPolicy/ManagedSummary'
import { GroupPicker } from '@/components/windowsPolicy/GroupPicker'
import { groupName, WP_BASE } from '@/components/windowsPolicy/policyMeta'
import { CATEGORIES, type CategoryId, type CategorySettings } from '@/data/windowsPolicySchema'
import { buildPolicy, firstInvalidCategory, isNameTaken, kioskAppProblem, validateCategory, type PolicyDraft } from '@/lib/windowsPolicy'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { cn } from '@/lib/utils'

const STEPS = [
  { key: 'basics', label: 'Basics' },
  { key: 'manage', label: 'What to manage' },
  { key: 'configure', label: 'Configure' },
  { key: 'assign', label: 'Assign' },
  { key: 'review', label: 'Review & save' },
]

const settingCount = (id: CategoryId) =>
  CATEGORIES.find((c) => c.id === id)!.sections.reduce((n, s) => n + s.settings.length, 0)

export function WindowsPolicyWizard() {
  const { policies, addPolicy } = useWindowsPolicies()
  const navigate = useNavigate()
  const saved = useRef(false)

  const [step, setStep] = useState(0)
  const [sub, setSub] = useState(0)
  const [returnToReview, setReturnToReview] = useState(false)
  const [tried, setTried] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState<PolicyDraft>({ name: '', description: '', chosen: [], values: {}, groupIds: [] })

  const chosen = useMemo(() => CATEGORIES.filter((c) => draft.chosen.includes(c.id)), [draft.chosen])
  const current = chosen[sub]

  const dirty =
    draft.name.trim() !== '' || draft.description.trim() !== '' || draft.chosen.length > 0 || draft.groupIds.length > 0
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => !saved.current && dirty && currentLocation.pathname !== nextLocation.pathname,
  )

  const nameError = !draft.name.trim()
    ? 'Enter a name'
    : isNameTaken(draft.name, policies)
      ? 'A policy with this name already exists'
      : null
  const categoryErrors = (id: CategoryId) =>
    validateCategory(CATEGORIES.find((c) => c.id === id)!, draft.values[id] ?? {})

  const setValues = (id: CategoryId, values: CategorySettings) =>
    setDraft((d) => ({ ...d, values: { ...d.values, [id]: values } }))
  const toggleCategory = (id: CategoryId) =>
    setDraft((d) => ({ ...d, chosen: d.chosen.includes(id) ? d.chosen.filter((c) => c !== id) : [...d.chosen, id] }))

  const kioskContext = {
    catalogApps: draft.chosen.includes('appCatalog') ? ((draft.values.appCatalog?.apps as string[]) ?? []) : [],
    onAddAppCatalog: () => {
      const next = [...draft.chosen, 'appCatalog' as CategoryId]
      setDraft((d) => ({ ...d, chosen: d.chosen.includes('appCatalog') ? d.chosen : next }))
      // Jump to App Catalog; it sits before Kiosk, so Next brings the admin back here.
      setSub(CATEGORIES.filter((c) => next.includes(c.id)).findIndex((c) => c.id === 'appCatalog'))
    },
  }

  const next = () => {
    if (step === 0) {
      setTried((t) => ({ ...t, basics: true }))
      if (nameError) return
    }
    if (step === 1) {
      setTried((t) => ({ ...t, manage: true }))
      if (chosen.length === 0) return
      setSub(0)
    }
    if (step === 2 && current) {
      setTried((t) => ({ ...t, [current.id]: true }))
      if (Object.keys(categoryErrors(current.id)).length > 0) return
      if (returnToReview) {
        setReturnToReview(false)
        return setStep(4)
      }
      if (sub < chosen.length - 1) return setSub(sub + 1)
    }
    setStep((s) => s + 1)
  }

  const back = () => {
    // Leaving the Configure step any way but Next drops the shortcut back to
    // Review, so categories ticked meanwhile get walked and validated.
    setReturnToReview(false)
    if (step === 0) return navigate(WP_BASE)
    if (step === 2 && sub > 0) return setSub(sub - 1)
    if (step === 3) setSub(Math.max(0, chosen.length - 1))
    setStep((s) => s - 1)
  }

  const editCategory = (i: number) => {
    setSub(i)
    setReturnToReview(true)
    setStep(2)
  }

  const save = () => {
    // Backstop: never save a chosen category that still has errors.
    const bad = firstInvalidCategory(chosen.map((c) => c.id), draft.values)
    if (bad) {
      setTried((t) => ({ ...t, [bad]: true }))
      setReturnToReview(true)
      setSub(chosen.findIndex((c) => c.id === bad))
      return setStep(2)
    }
    const created = addPolicy(buildPolicy(draft, policies.length + 1, CATEGORIES))
    saved.current = true
    navigate(`${WP_BASE}/${created.id}`, { state: { justSaved: true } })
  }

  const kioskProblem = kioskAppProblem({ categories: buildPolicy(draft, 0, CATEGORIES).categories })

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <DiscardDraftDialog blocker={blocker} what="policy" />
      <PageHeader
        breadcrumb={[
          { label: 'Mobile Device Management' },
          { label: 'Windows' },
          { label: 'Policies', to: WP_BASE },
          { label: 'Create policy' },
        ]}
        title="Create policy"
      />

      <Card className="p-6">
        <Stepper steps={STEPS} current={step} onStepClick={(i) => {
            if (i >= step) return
            setReturnToReview(false)
            setStep(i)
          }} />
        {step === 2 && chosen.length > 1 && (
          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4" aria-label="Categories to configure">
            {chosen.map((c, i) => (
              <button
                key={c.id}
                type="button"
                disabled={i > sub}
                onClick={() => i < sub && setSub(i)}
                aria-current={i === sub ? 'step' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
                  i === sub && 'border-brand/40 bg-brand/5 text-brand',
                  i < sub && 'text-foreground hover:bg-accent',
                  i > sub && 'text-muted-foreground',
                )}
              >
                {i < sub ? <Check className="size-3" /> : <c.icon className="size-3" />}
                {c.label}
              </button>
            ))}
          </div>
        )}
      </Card>

      <div className="min-h-[320px]">
        {step === 0 && (
          <Card className="max-w-2xl space-y-5 p-6">
            <div className="space-y-1.5">
              <Label htmlFor="wp-name">
                Name<span className="ml-0.5 text-destructive">*</span>
              </Label>
              <Input
                id="wp-name"
                autoFocus
                value={draft.name}
                aria-invalid={!!(tried.basics && nameError)}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="For example, Baseline security"
              />
              {tried.basics && nameError && <p className="text-xs text-destructive">{nameError}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wp-desc">Description</Label>
              <Textarea
                id="wp-desc"
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                placeholder="What this policy is for"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              New policies go to the bottom of the list. Change the priority from the list.
            </p>
          </Card>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORIES.map((c) => {
                const on = draft.chosen.includes(c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleCategory(c.id)}
                    className={cn(
                      'relative flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-brand/40',
                      on && 'border-brand/40 bg-brand/5',
                    )}
                  >
                    <span className={cn('flex size-8 items-center justify-center rounded-lg bg-secondary text-muted-foreground', on && 'bg-brand/10 text-brand')}>
                      <c.icon className="size-4" />
                    </span>
                    <span className="text-sm font-semibold text-foreground">{c.label}</span>
                    <span className="text-xs text-muted-foreground">{c.description}</span>
                    <span className="mt-auto text-xs text-muted-foreground tabular-nums">{settingCount(c.id)} settings</span>
                    {on && <Check className="absolute top-3 right-3 size-4 text-brand" />}
                  </button>
                )
              })}
            </div>
            {tried.manage && chosen.length === 0 && (
              <p className="text-sm text-destructive">Choose at least one thing to manage</p>
            )}
          </div>
        )}

        {step === 2 && current && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold">{current.label}</h2>
              <p className="text-sm text-muted-foreground">
                Settings you leave alone stay Not configured: devices keep what they have.
              </p>
            </div>
            <CategoryEditor
              key={current.id}
              category={current}
              values={draft.values[current.id] ?? {}}
              onChange={(v) => setValues(current.id, v)}
              errors={tried[current.id] ? categoryErrors(current.id) : {}}
              context={current.id === 'kiosk' ? kioskContext : undefined}
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <GroupPicker value={draft.groupIds} onChange={(groupIds) => setDraft((d) => ({ ...d, groupIds }))} />
            {draft.groupIds.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Not assigned: this policy won't reach any device until you add a group.
              </p>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            {(draft.groupIds.length === 0 || kioskProblem) && (
              <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {draft.groupIds.length === 0 && (
                  <p className="flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0" />
                    Not assigned: this policy won't reach any device until you add a group.
                  </p>
                )}
                {kioskProblem && (
                  <p className="flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0" />
                    {kioskProblem}
                  </p>
                )}
              </div>
            )}
            <ReviewBlock title="Basics" onEdit={() => setStep(0)}>
              <p className="text-sm font-medium">{draft.name.trim()}</p>
              {draft.description.trim() && <p className="text-sm text-muted-foreground">{draft.description.trim()}</p>}
              <p className="text-xs text-muted-foreground">Priority {policies.length + 1} of {policies.length + 1}</p>
            </ReviewBlock>
            {chosen.map((c, i) => (
              <ReviewBlock key={c.id} title={c.label} icon={<c.icon className="size-4" />} onEdit={() => editCategory(i)}>
                <ManagedSummary category={c} values={draft.values[c.id] ?? {}} />
              </ReviewBlock>
            ))}
            <ReviewBlock title="Assigned groups" onEdit={() => setStep(3)}>
              {draft.groupIds.length === 0 ? (
                <p className="text-sm text-muted-foreground">None</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {draft.groupIds.map((g) => (
                    <span key={g} className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{groupName(g)}</span>
                  ))}
                </div>
              )}
            </ReviewBlock>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t pt-5">
        <Button variant="ghost" onClick={back}>
          <ArrowLeft className="size-4" />
          {step === 0 ? 'Cancel' : 'Back'}
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={next}>
            {step === 2 && returnToReview ? 'Back to review' : 'Next'}
            <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={save}>
            <ShieldCheck className="size-4" />
            Save policy
          </Button>
        )}
      </div>
    </div>
  )
}

function ReviewBlock({
  title,
  icon,
  onEdit,
  children,
}: {
  title: string
  icon?: ReactNode
  onEdit: () => void
  children: ReactNode
}) {
  return (
    <Card className="gap-3 p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {icon && <span className="text-muted-foreground">{icon}</span>}
          {title}
        </h3>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          Edit
        </Button>
      </div>
      {children}
    </Card>
  )
}

