// Create a Windows Management Policy, laid out like the Apple Profile builder:
// a sticky header (back link, editable name, summary, Cancel / Create), dot
// steps, and a slim bottom bar that only moves between steps.
//   Basics → Configure → Assign → Review & save
// There is no "What to manage" step: every category is listed in Configure,
// and a category is part of the policy once anything in it is set.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useBlocker, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Counter, DiscardDraftDialog } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { StepTabs } from '@/pages/profiles/ConfigProfileEditorV2'
import { CategoryEditor } from '@/components/windowsPolicy/CategoryEditor'
import { ManagedSummary } from '@/components/windowsPolicy/ManagedSummary'
import { GroupPicker } from '@/components/windowsPolicy/GroupPicker'
import { groupName, WP_BASE } from '@/components/windowsPolicy/policyMeta'
import { CATEGORIES, type CategoryId, type CategorySettings } from '@/data/windowsPolicySchema'
import {
  buildPolicy, firstInvalidCategory, isNameTaken, kioskAppProblem, managedSettings, validateCategory,
  type PolicyDraft,
} from '@/lib/windowsPolicy'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { cn } from '@/lib/utils'

const STEPS = ['Basics', 'Configure', 'Assign', 'Review & save'] as const
const [BASICS, CONFIGURE, ASSIGN, REVIEW] = [0, 1, 2, 3]

export function WindowsPolicyWizard() {
  const { policies, addPolicy } = useWindowsPolicies()
  const navigate = useNavigate()
  const saved = useRef(false)

  const [step, setStep] = useState(BASICS)
  const [active, setActive] = useState<CategoryId | null>(CATEGORIES[0].id)
  const [tried, setTried] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState<PolicyDraft>({ name: '', description: '', chosen: [], values: {}, groupIds: [] })
  // 1 = highest. A new policy goes to the bottom unless the admin picks a place.
  const [priority, setPriority] = useState(policies.length + 1)

  /** Categories with at least one setting that will be saved (hidden values don't count). */
  const configured = useMemo(
    () => CATEGORIES.filter((c) => managedSettings(c, draft.values[c.id] ?? {}).length > 0),
    [draft.values],
  )
  const ids = configured.map((c) => c.id)
  const full: PolicyDraft = { ...draft, chosen: ids }

  const dirty = draft.name.trim() !== '' || configured.length > 0 || draft.groupIds.length > 0
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => !saved.current && dirty && currentLocation.pathname !== nextLocation.pathname,
  )

  const nameError = !draft.name.trim()
    ? 'Enter a name'
    : isNameTaken(draft.name, policies)
      ? 'A policy with this name already exists'
      : null
  const errorsFor = (id: CategoryId) => validateCategory(CATEGORIES.find((c) => c.id === id)!, draft.values[id] ?? {})

  const setName = (name: string) => setDraft((d) => ({ ...d, name }))
  const setValues = (id: CategoryId, values: CategorySettings) =>
    setDraft((d) => ({ ...d, values: { ...d.values, [id]: values } }))

  const kioskContext = {
    catalogApps: (draft.values.appCatalog?.apps as string[] | undefined) ?? [],
    onAddAppCatalog: () => setActive('appCatalog'),
  }

  /** Can the admin leave `from`? Marks what to show and returns false if not. */
  const check = (from: number) => {
    if (from === BASICS) {
      setTried((t) => ({ ...t, basics: true }))
      return !nameError
    }
    if (from === CONFIGURE) {
      setTried((t) => ({ ...t, configure: true }))
      if (configured.length === 0) return false
      const bad = firstInvalidCategory(ids, draft.values)
      if (bad) {
        setTried((t) => ({ ...t, [bad]: true }))
        setActive(bad)
        return false
      }
    }
    return true
  }

  /** Jump to a step: back always works; forward checks every step on the way. */
  const go = (to: number) => {
    for (let s = step; s < to; s++) {
      if (!check(s)) return setStep(s)
    }
    setStep(to)
  }

  const save = () => {
    for (const s of [BASICS, CONFIGURE]) {
      if (!check(s)) return setStep(s)
    }
    // order n − 0.5 lands just above today's n; the store renumbers 1..N.
    const created = addPolicy(buildPolicy(full, priority - 0.5, CATEGORIES))
    saved.current = true
    navigate(`${WP_BASE}/${created.id}`, { state: { justSaved: true } })
  }

  const kioskProblem = kioskAppProblem({ categories: buildPolicy(full, 0, CATEGORIES).categories })
  const reach = draft.groupIds.length === 0 ? 'Not assigned' : `${draft.groupIds.length} ${draft.groupIds.length === 1 ? 'group' : 'groups'}`

  return (
    <div className="flex flex-1 flex-col">
      <DiscardDraftDialog blocker={blocker} what="policy" />

      {/* Header: same shape as the Apple Profile builder's */}
      <header className="sticky top-0 z-20 -mx-4 -mt-7 mb-6 bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3 pt-3">
          <Link to={WP_BASE} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-4" />
            Windows Policies
          </Link>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-2 pb-4">
          <div className="min-w-0 flex-1">
            <input
              value={draft.name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name this policy"
              aria-label="Policy name"
              className={cn(
                '-ml-1.5 w-full max-w-xl truncate rounded-md bg-transparent px-1.5 text-2xl font-semibold tracking-tight outline-none hover:bg-secondary/70 focus:bg-secondary focus:ring-2 focus:ring-ring/40',
                !draft.name.trim() && 'placeholder:text-muted-foreground/50',
              )}
            />
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span>Windows policy</span>
              <span aria-hidden>·</span>
              <span className="tabular-nums">Priority {priority} of {policies.length + 1}</span>
              <span aria-hidden>·</span>
              <span>
                {configured.length} {configured.length === 1 ? 'category' : 'categories'}
              </span>
              <span aria-hidden>·</span>
              <span>{reach}</span>
              {!draft.name.trim() && <span>· Add a name to save</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate(WP_BASE)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!draft.name.trim()}>
              <Check className="size-4" />
              Create policy
            </Button>
          </div>
        </div>
        <StepTabs steps={STEPS} step={step} onPick={go} locked={!draft.name.trim()} />
      </header>

      {step === BASICS && (
        <div className="mx-auto w-full max-w-4xl">
          <Card className="gap-0 p-0">
            <div className="space-y-5 p-6">
              <div className="space-y-1.5">
                <Label htmlFor="wp-name">
                  Name<span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">Shown in the policy list and on device reports.</p>
                <Input
                  id="wp-name"
                  value={draft.name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Corporate laptop baseline"
                  aria-invalid={tried.basics && !!nameError}
                  autoFocus
                />
                {tried.basics && nameError && <p className="text-xs text-destructive">{nameError}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wp-priority">Priority</Label>
                <p className="text-xs text-muted-foreground">1 is highest. The higher policy wins a conflict.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <Counter id="wp-priority" label="Priority" value={priority} onChange={setPriority} min={1} max={policies.length + 1} />
                  <p className="text-sm text-muted-foreground">
                    {priority <= policies.length ? (
                      <>
                        Above <span className="font-medium text-foreground">{policies[priority - 1].name}</span>
                      </>
                    ) : policies.length ? (
                      'Last, below every other policy'
                    ) : (
                      'The first policy'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {step === CONFIGURE && (
        <ConfigureStep
          active={active}
          setActive={setActive}
          values={draft.values}
          onChange={setValues}
          errorsFor={(id) => (tried[id] ? errorsFor(id) : {})}
          hasErrors={(id) => !!tried[id] && Object.keys(errorsFor(id)).length > 0}
          kioskContext={kioskContext}
          emptyError={tried.configure && configured.length === 0}
        />
      )}

      {step === ASSIGN && (
        <div className="mx-auto w-full max-w-6xl space-y-3">
          <GroupPicker value={draft.groupIds} onChange={(groupIds) => setDraft((d) => ({ ...d, groupIds }))} />
          {draft.groupIds.length === 0 && (
            <p className="text-sm text-muted-foreground">Not assigned: this policy won't reach any device until you add a group.</p>
          )}
        </div>
      )}

      {step === REVIEW && (
        <div className="mx-auto w-full max-w-4xl space-y-4">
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
          <ReviewBlock title="Basics" onEdit={() => setStep(BASICS)}>
            <p className="text-sm font-medium">{draft.name.trim()}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              Priority {priority} of {policies.length + 1}
            </p>
          </ReviewBlock>
          {configured.map((c) => (
            <ReviewBlock
              key={c.id}
              title={c.label}
              icon={<c.icon className="size-4" />}
              onEdit={() => {
                setActive(c.id)
                setStep(CONFIGURE)
              }}
            >
              <ManagedSummary category={c} values={draft.values[c.id] ?? {}} />
            </ReviewBlock>
          ))}
          <ReviewBlock title="Assigned groups" onEdit={() => setStep(ASSIGN)}>
            {draft.groupIds.length === 0 ? (
              <p className="text-sm text-muted-foreground">None</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {draft.groupIds.map((g) => (
                  <span key={g} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium">
                    {groupName(g)}
                  </span>
                ))}
              </div>
            )}
          </ReviewBlock>
        </div>
      )}

      {/* The bottom bar only moves between steps; saving lives in the header. */}
      <PageFooter wide compact>
        {step > BASICS && (
          <Button variant="ghost" onClick={() => setStep(step - 1)}>
            <ArrowLeft className="size-4" />
            {STEPS[step - 1]}
          </Button>
        )}
        {step < REVIEW && (
          <Button className="ml-auto" variant="outline" disabled={!draft.name.trim()} onClick={() => go(step + 1)}>
            Next: {STEPS[step + 1]}
            <ArrowRight className="size-4" />
          </Button>
        )}
      </PageFooter>
    </div>
  )
}

/**
 * Every category on the left, the chosen one on the right — the Apple Profile
 * Settings layout. A category shows a count once something in it is set.
 */
function ConfigureStep({
  active,
  setActive,
  values,
  onChange,
  errorsFor,
  hasErrors,
  kioskContext,
  emptyError,
}: {
  active: CategoryId | null
  setActive: (id: CategoryId | null) => void
  values: PolicyDraft['values']
  onChange: (id: CategoryId, v: CategorySettings) => void
  errorsFor: (id: CategoryId) => Record<string, string>
  hasErrors: (id: CategoryId) => boolean
  kioskContext: { catalogApps: string[]; onAddAppCatalog: () => void }
  emptyError: boolean
}) {
  const count = (id: CategoryId) => managedSettings(CATEGORIES.find((c) => c.id === id)!, values[id] ?? {}).length
  const onCount = CATEGORIES.filter((c) => count(c.id) > 0).length

  // When another step opens a category (a validation jump, "Add App Catalog"), bring it into view.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (active) document.getElementById(`cat-${active}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [active])

  return (
    <div className="mx-auto w-full max-w-4xl space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted-foreground">Settings you leave alone stay Not configured: devices keep what they have.</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {onCount} of {CATEGORIES.length} configured
        </p>
      </div>
      {emptyError && <p className="text-sm text-destructive">Configure at least one setting</p>}

      <Card className="gap-0 divide-y overflow-hidden p-0">
        {CATEGORIES.map((c) => {
          const open = c.id === active
          const n = count(c.id)
          const bad = hasErrors(c.id)
          return (
            <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-40">
              <h2>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`cat-${c.id}-body`}
                  onClick={() => setActive(open ? null : c.id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-secondary/50"
                >
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-lg border',
                      n ? 'bg-card text-foreground' : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    <c.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{c.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{c.description}</span>
                  </span>
                  {bad ? (
                    <span className="shrink-0 text-xs font-medium text-destructive">Needs a fix</span>
                  ) : n > 0 ? (
                    <span className="shrink-0 rounded-full border px-2 py-px text-xs font-medium tabular-nums">
                      {n} {n === 1 ? 'setting' : 'settings'}
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-muted-foreground">Not configured</span>
                  )}
                  <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
                </button>
              </h2>
              {open && (
                <div id={`cat-${c.id}-body`} className="border-t bg-card px-5 pb-4 pl-[4.75rem]">
                  <CategoryEditor
                    flat
                    category={c}
                    values={values[c.id] ?? {}}
                    onChange={(v) => onChange(c.id, v)}
                    errors={errorsFor(c.id)}
                    context={c.id === 'kiosk' ? kioskContext : undefined}
                  />
                </div>
              )}
            </section>
          )
        })}
      </Card>
    </div>
  )
}

function ReviewBlock({ title, icon, onEdit, children }: { title: string; icon?: ReactNode; onEdit: () => void; children: ReactNode }) {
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
