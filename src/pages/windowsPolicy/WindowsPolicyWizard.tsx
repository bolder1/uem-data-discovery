// Create a Windows Management Policy, laid out like the Apple Profile builder:
// a sticky header (back link, editable name, summary, Cancel / Create), dot
// steps, and a slim bottom bar that only moves between steps.
//   Basics → Configure → Assign → Review & save
// There is no "What to manage" step: every category is listed in Configure,
// and a category is part of the policy once anything in it is set.
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useBlocker, useNavigate, useSearchParams } from '@/lib/router'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  CheckCircle2,
  CircleAlert,
  FileText,
  Monitor,
  Pencil,
  ShieldCheck,
  Users,
} from 'lucide-react'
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
import { GroupIcon } from '@/components/windowsPolicy/GroupIcon'
import { deviceCount, groupName, WP_BASE } from '@/components/windowsPolicy/policyMeta'
import { CATEGORIES, type CategoryDef, type CategoryId, type CategorySettings } from '@/data/windowsPolicySchema'
import {
  buildPolicy, firstInvalidCategory, isNameTaken, kioskAppProblem, managedSettings, validateCategory,
  type PolicyDraft,
} from '@/lib/windowsPolicy'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { cn } from '@/lib/utils'
import { useConsoleVersion } from '@/lib/consoleVersion'
import { findTemplate, templateToDraft, type PolicyTemplate } from '@/data/policyTemplates'
import { StartFromStep } from '@/proposed/templates/StartFromStep'

const STEPS = ['Basics', 'Configure', 'Assign', 'Review & save'] as const
const [BASICS, CONFIGURE, ASSIGN, REVIEW] = [0, 1, 2, 3]

export function WindowsPolicyWizard({ initialDraft }: { initialDraft?: Partial<PolicyDraft> } = {}) {
  const { policies, addPolicy } = useWindowsPolicies()
  const navigate = useNavigate()
  const saved = useRef(false)
  // Proposed only: start from a template (?template=<id>, or the Start from picker).
  const proposed = useConsoleVersion() === 'proposed'
  const [params] = useSearchParams()
  const [startedFrom, setStartedFrom] = useState<PolicyTemplate | undefined>(() => {
    const t = proposed && !initialDraft ? findTemplate(params.get('template')) : undefined
    return t?.platform === 'windows' ? t : undefined
  })

  const [step, setStep] = useState(BASICS)
  const [active, setActive] = useState<CategoryId>(CATEGORIES[0].id)
  const [tried, setTried] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState<PolicyDraft>(() => ({
    name: '', description: '', chosen: [], values: {}, groupIds: [],
    ...(initialDraft ?? (startedFrom ? templateToDraft(startedFrom) : {})),
  }))
  const pickTemplate = (t: PolicyTemplate | null) => {
    setStartedFrom(t ?? undefined)
    setDraft((d) => ({ ...d, ...(t ? templateToDraft(t) : { chosen: [], values: {} }) }))
  }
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
              {startedFrom && <span>· Started from {startedFrom.name}</span>}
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
              {proposed && <StartFromStep value={startedFrom?.id} onPick={pickTemplate} />}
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
        <ReviewStep
          name={draft.name.trim()}
          priority={priority}
          total={policies.length + 1}
          above={priority <= policies.length ? policies[priority - 1].name : null}
          categories={configured}
          values={draft.values}
          groupIds={draft.groupIds}
          kioskProblem={kioskProblem}
          onEditBasics={() => setStep(BASICS)}
          onEditCategory={(id) => {
            setActive(id)
            setStep(CONFIGURE)
          }}
          onEditGroups={() => setStep(ASSIGN)}
        />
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
  active: CategoryId
  setActive: (id: CategoryId) => void
  values: PolicyDraft['values']
  onChange: (id: CategoryId, v: CategorySettings) => void
  errorsFor: (id: CategoryId) => Record<string, string>
  hasErrors: (id: CategoryId) => boolean
  kioskContext: { catalogApps: string[]; onAddAppCatalog: () => void }
  emptyError: boolean
}) {
  const cat = CATEGORIES.find((c) => c.id === active)!
  const count = (id: CategoryId) => managedSettings(CATEGORIES.find((c) => c.id === id)!, values[id] ?? {}).length
  const onCount = CATEGORIES.filter((c) => count(c.id) > 0).length

  return (
    <Card className="grid gap-0 overflow-hidden p-0 md:h-[max(420px,calc(100svh-324px))] md:grid-cols-[280px_1fr] md:grid-rows-[minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col border-b md:border-r md:border-b-0">
        <div className="border-b px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">Categories</h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {onCount} of {CATEGORIES.length} configured
            </p>
          </div>
          {emptyError && <p className="mt-1 text-xs text-destructive">Configure at least one setting</p>}
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
          {CATEGORIES.map((c) => {
            const sel = c.id === active
            const n = count(c.id)
            const bad = hasErrors(c.id)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setActive(c.id)}
                  aria-current={sel ? 'true' : undefined}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left transition-colors', sel ? 'bg-brand/10' : 'hover:bg-secondary')}
                >
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-md',
                      sel ? 'bg-card text-brand shadow-xs' : n ? 'bg-brand/10 text-brand' : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    <c.icon className="size-3.5" />
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate text-sm', sel && 'font-medium text-brand')}>{c.label}</span>
                  {bad ? (
                    <span className="shrink-0 rounded-full bg-destructive/10 px-1.5 text-2xs font-medium text-destructive">Fix</span>
                  ) : (
                    n > 0 && (
                      <span className="shrink-0 rounded-full bg-brand/10 px-1.5 text-2xs font-medium text-brand tabular-nums">{n}</span>
                    )
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="min-w-0 overflow-y-auto p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold">{cat.label}</h2>
          <p className="text-sm text-muted-foreground">Settings you leave alone stay Not configured: devices keep what they have.</p>
        </div>
        <CategoryEditor
          key={cat.id}
          category={cat}
          values={values[cat.id] ?? {}}
          onChange={(v) => onChange(cat.id, v)}
          errors={errorsFor(cat.id)}
          context={cat.id === 'kiosk' ? kioskContext : undefined}
        />
      </div>
    </Card>
  )
}

/** Review & save: what the policy sets on the left; readiness, basics and reach on the right. */
function ReviewStep({
  name,
  priority,
  total,
  above,
  categories,
  values,
  groupIds,
  kioskProblem,
  onEditBasics,
  onEditCategory,
  onEditGroups,
}: {
  name: string
  priority: number
  total: number
  above: string | null
  categories: CategoryDef[]
  values: PolicyDraft['values']
  groupIds: string[]
  kioskProblem: string | null
  onEditBasics: () => void
  onEditCategory: (id: CategoryId) => void
  onEditGroups: () => void
}) {
  const counts = categories.map((c) => managedSettings(c, values[c.id] ?? {}).length)
  const settings = counts.reduce((a, b) => a + b, 0)
  const devices = deviceCount(groupIds)
  const checks = [
    { ok: !!name, label: name ? 'Named' : 'Needs a name' },
    { ok: settings > 0, label: `${settings} ${settings === 1 ? 'setting' : 'settings'} in ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}` },
    {
      ok: groupIds.length > 0,
      label: groupIds.length ? `Reaches ${devices} ${devices === 1 ? 'device' : 'devices'}` : "Not assigned: won't reach any device",
    },
    ...(kioskProblem ? [{ ok: false, label: kioskProblem }] : []),
  ]
  const open = checks.filter((c) => !c.ok).length

  return (
    <div className="mx-auto grid w-full max-w-6xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        {categories.map((c, i) => (
          <Card key={c.id} className="gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-secondary/60 text-muted-foreground">
                <c.icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">{c.label}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {counts[i]} {counts[i] === 1 ? 'setting' : 'settings'}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onEditCategory(c.id)}>
                <Pencil className="size-3.5" />
                Edit
              </Button>
            </div>
            <ManagedSummary category={c} values={values[c.id] ?? {}} />
          </Card>
        ))}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-52">
        <Card className={cn('gap-3 p-5', open ? 'border-warning-200' : 'border-success-200')}>
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-full',
                open ? 'bg-warning-50 text-warning-700' : 'bg-success-50 text-success-700',
              )}
            >
              {open ? <AlertTriangle className="size-4" /> : <ShieldCheck className="size-4" />}
            </span>
            <div>
              <h3 className="text-sm font-semibold">{open ? `${open} ${open === 1 ? 'thing' : 'things'} to check` : 'Ready to create'}</h3>
              <p className="text-xs text-muted-foreground">{open ? 'You can still create it.' : 'Everything looks good.'}</p>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2">
                {c.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-600" />
                ) : (
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-600" />
                )}
                <span className={c.ok ? 'text-foreground' : 'text-warning-800'}>{c.label}</span>
              </li>
            ))}
          </ul>
        </Card>

        <AsideCard title="Basics" icon={<FileText className="size-4" />} onEdit={onEditBasics}>
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            <ArrowUpDown className="size-3.5" />
            Priority {priority} of {total}
            {above && <span className="truncate">· above {above}</span>}
          </p>
        </AsideCard>

        <AsideCard title="Assigned groups" icon={<Users className="size-4" />} onEdit={onEditGroups}>
          {groupIds.length === 0 ? (
            <p className="text-sm text-muted-foreground">None yet</p>
          ) : (
            <>
              <ul className="space-y-1.5">
                {groupIds.map((g) => (
                  <li key={g} className="flex items-center gap-2 text-sm">
                    <GroupIcon size="sm" />
                    <span className="truncate">{groupName(g)}</span>
                  </li>
                ))}
              </ul>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Monitor className="size-3.5" />
                {devices} {devices === 1 ? 'device' : 'devices'}
              </p>
            </>
          )}
        </AsideCard>
      </aside>
    </div>
  )
}

function AsideCard({ title, icon, onEdit, children }: { title: string; icon: ReactNode; onEdit: () => void; children: ReactNode }) {
  return (
    <Card className="gap-2.5 p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-muted-foreground">{icon}</span>
          {title}
        </h3>
        <Button variant="ghost" size="sm" className="-mr-2 h-7" onClick={onEdit}>
          <Pencil className="size-3.5" />
          Edit
        </Button>
      </div>
      {children}
    </Card>
  )
}
