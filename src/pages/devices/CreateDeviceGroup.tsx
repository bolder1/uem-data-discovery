// UEM revamp → Devices → Create device group. Type → rules (or pick devices) →
// review, with a live "Matches N devices" preview so the admin sees who's in
// before anything targets the group. Multi-step, so a Stepper page (DESIGN.md).
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Plus, Search, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, StatusDot, Stepper } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { HEALTH_META, deviceHealth, inventory, type InventoryDevice } from '@/data/deviceInventory'
import {
  RULE_FIELDS, addDeviceGroup, evaluateGroup, fieldLabel, ruleSummary, useDeviceGroups,
  type GroupRule, type GroupType, type RuleField, type RuleMatch, type RuleOp,
} from '@/data/deviceGroups'

const steps = [
  { key: 'type', label: 'Type' },
  { key: 'members', label: 'Members' },
  { key: 'review', label: 'Review' },
]
const PREVIEW_ROWS = 8
const PICK_ROWS = 50
const NO_DEVICES: InventoryDevice[] = []

const types: { value: GroupType; label: string; note: string }[] = [
  { value: 'Smart', label: 'Smart group', note: 'Membership comes from rules, like OS or department. Devices join and leave on their own.' },
  { value: 'Static', label: 'Static group', note: 'You pick the devices. Good for pilots and one-off sets.' },
]

function DeviceLine({ d }: { d: InventoryDevice }) {
  const h = deviceHealth(d)
  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      <span className="min-w-0 flex-1 truncate">
        <Link to={`/devices/${d.id}`} className="font-medium hover:underline">{d.name}</Link>
        <span className="text-muted-foreground"> · {d.platform} · {d.departmentName}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium"><StatusDot className={HEALTH_META[h].dot} />{h}</span>
    </div>
  )
}

function RuleRow({ rule, onChange, onRemove, removable }: {
  rule: GroupRule; onChange: (r: GroupRule) => void; onRemove: () => void; removable: boolean
}) {
  const values = RULE_FIELDS.find((f) => f.field === rule.field)?.values ?? []
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={rule.field} onValueChange={(f) => {
        const field = f as RuleField
        onChange({ field, op: rule.op, value: RULE_FIELDS.find((x) => x.field === field)?.values[0] ?? '' })
      }}>
        <SelectTrigger className="h-9 w-44" aria-label="Field"><SelectValue /></SelectTrigger>
        <SelectContent>
          {RULE_FIELDS.map((f) => <SelectItem key={f.field} value={f.field}>{f.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={rule.op} onValueChange={(op) => onChange({ ...rule, op: op as RuleOp })}>
        <SelectTrigger className="h-9 w-24" aria-label="Operator"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="is">is</SelectItem>
          <SelectItem value="is not">is not</SelectItem>
        </SelectContent>
      </Select>
      <Select value={rule.value} onValueChange={(value) => onChange({ ...rule, value })}>
        <SelectTrigger className="h-9 w-44" aria-label={`${fieldLabel(rule.field)} value`}><SelectValue /></SelectTrigger>
        <SelectContent>
          {values.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button variant="ghost" size="icon" className="size-8" disabled={!removable} onClick={onRemove} aria-label="Remove rule">
        <Trash2 className="size-4" />
      </Button>
    </div>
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

export function CreateDeviceGroup() {
  const navigate = useNavigate()
  const newTenant = useEmptyTenant()
  const devices = newTenant ? NO_DEVICES : inventory
  const existing = useDeviceGroups()
  // "Duplicate" on the list opens this page prefilled from another group.
  const [params] = useSearchParams()
  const from = existing.find((g) => g.id === params.get('from'))

  const [step, setStep] = useState(from ? 1 : 0)
  const [type, setType] = useState<GroupType>(from?.type ?? 'Smart')
  const [name, setName] = useState(from ? `${from.name} copy` : '')
  const [description, setDescription] = useState(from?.description ?? '')
  const [match, setMatch] = useState<RuleMatch>(from?.match ?? 'all')
  const [rules, setRules] = useState<GroupRule[]>(from?.rules.length ? from.rules : [{ field: 'os', op: 'is', value: 'macOS' }])
  const [picked, setPicked] = useState<string[]>(from?.members ?? [])
  const [query, setQuery] = useState('')

  const draft = { type, rules, match, members: picked }
  const matched = useMemo(() => evaluateGroup({ type, rules, match, members: picked }, devices), [type, rules, match, picked, devices])

  const q = query.trim().toLowerCase()
  const pickable = devices.filter((d) => !q || `${d.name} ${d.serial} ${d.owner?.name ?? ''} ${d.departmentName}`.toLowerCase().includes(q))

  const nameTaken = existing.some((g) => g.name.trim().toLowerCase() === name.trim().toLowerCase())
  const ready = [true, name.trim().length > 0 && !nameTaken && (type === 'Smart' ? rules.length > 0 : picked.length > 0), true][step]

  const setRule = (i: number) => (r: GroupRule) => setRules(rules.map((x, j) => (j === i ? r : x)))
  const togglePick = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])

  const create = () => {
    const id = `dg-new-${Date.now().toString(36)}`
    addDeviceGroup({
      id, name: name.trim(), description: description.trim(), type, match,
      rules: type === 'Smart' ? rules : [], members: type === 'Static' ? picked : [],
      createdAt: new Date().toISOString(), createdBy: 'gautam',
    })
    navigate(`/devices/groups?created=${id}`)
  }

  const preview = (
    <Card className="gap-0 py-0">
      <div className="border-b px-5 py-3">
        <p className="text-sm font-semibold" aria-live="polite">
          Matches <span className="tabular-nums">{matched.length}</span> {matched.length === 1 ? 'device' : 'devices'}
        </p>
        <p className="text-xs text-muted-foreground">
          {newTenant ? 'No devices are enrolled yet. The group fills as they join.' : `Out of ${devices.length} enrolled devices`}
        </p>
      </div>
      {matched.length ? (
        <ul className="divide-y">
          {matched.slice(0, PREVIEW_ROWS).map((d) => <li key={d.id} className="px-5 py-2.5"><DeviceLine d={d} /></li>)}
          {matched.length > PREVIEW_ROWS && (
            <li className="px-5 py-2.5 text-xs text-muted-foreground">and {matched.length - PREVIEW_ROWS} more</li>
          )}
        </ul>
      ) : (
        !newTenant && <p className="px-5 py-4 text-sm text-muted-foreground">No devices match these rules right now.</p>
      )}
    </Card>
  )

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        breadcrumb={[{ label: 'Devices', to: '/devices' }, { label: 'Device groups', to: '/devices/groups' }, { label: 'Create group' }]}
        title="Create device group"
        description="Group devices by rules or by hand, then target the group from policies, apps and updates."
      />
      <Card className="px-6 py-4"><Stepper steps={steps} current={step} onStepClick={setStep} /></Card>

      {step === 0 && (
        <div className="grid max-w-3xl gap-3 sm:grid-cols-2">
          {types.map((t) => {
            const selected = type === t.value
            return (
              <button key={t.value} type="button" aria-pressed={selected} onClick={() => setType(t.value)}
                className={cn('rounded-xl border bg-card p-4 text-left transition-colors', selected ? 'border-brand/40 bg-brand/5' : 'hover:border-foreground/20')}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{t.label}</p>
                  {selected && <Check className="size-4 shrink-0 text-brand" />}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.note}</p>
              </button>
            )
          })}
        </div>
      )}

      {step === 1 && (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem]">
          <Card className="space-y-6 p-6">
            <div className="space-y-2">
              <Label htmlFor="g-name">Name</Label>
              <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Finance laptops" aria-invalid={nameTaken || undefined} />
              {nameTaken && <p className="text-xs text-red-600">A group with this name already exists.</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="g-desc">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Textarea id="g-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>

            {type === 'Smart' ? (
              <fieldset className="space-y-3">
                <legend className="pb-1 text-sm font-medium">Rules</legend>
                <div className="flex items-center gap-2 text-sm">
                  <span>Devices that match</span>
                  <Select value={match} onValueChange={(v) => setMatch(v as RuleMatch)}>
                    <SelectTrigger className="h-8 w-24" aria-label="Match"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">all</SelectItem>
                      <SelectItem value="any">any</SelectItem>
                    </SelectContent>
                  </Select>
                  <span>of these rules</span>
                </div>
                <div className="space-y-2">
                  {rules.map((r, i) => (
                    <RuleRow key={i} rule={r} onChange={setRule(i)} removable={rules.length > 1}
                      onRemove={() => setRules(rules.filter((_, j) => j !== i))} />
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={() => setRules([...rules, { field: 'compliance', op: 'is', value: 'Not compliant' }])}>
                  <Plus className="size-4" />Add rule
                </Button>
              </fieldset>
            ) : (
              <fieldset className="space-y-3">
                <legend className="pb-1 text-sm font-medium">Devices <span className="font-normal text-muted-foreground tabular-nums">({picked.length} picked)</span></legend>
                {devices.length ? (
                  <>
                    <div className="relative max-w-sm">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, serial or owner" aria-label="Search devices" className="h-9 pl-9" />
                    </div>
                    <ul className="max-h-96 divide-y overflow-y-auto rounded-lg border">
                      {pickable.slice(0, PICK_ROWS).map((d) => (
                        <li key={d.id}>
                          <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/40">
                            <Checkbox checked={picked.includes(d.id)} onCheckedChange={() => togglePick(d.id)} />
                            <span className="min-w-0 flex-1 truncate">
                              <span className="font-medium">{d.name}</span>
                              <span className="text-muted-foreground"> · {d.platform} · {d.serial}</span>
                            </span>
                          </label>
                        </li>
                      ))}
                      {!pickable.length && <li className="px-3 py-3 text-sm text-muted-foreground">No devices match “{query}”.</li>}
                    </ul>
                    {pickable.length > PICK_ROWS && (
                      <p className="text-xs text-muted-foreground">Showing {PICK_ROWS} of {pickable.length}. Search to narrow the list.</p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No devices to pick yet. <Link to="/devices/enroll" className="font-medium text-foreground hover:underline">Enroll a device</Link>, or go back and make a smart group that fills itself.
                  </p>
                )}
              </fieldset>
            )}
          </Card>
          {preview}
        </div>
      )}

      {step === 2 && (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem]">
          <Card className="p-6">
            <dl className="divide-y">
              <Row label="Type">{type}</Row>
              <Row label="Name">{name}</Row>
              {description.trim() && <Row label="Description">{description}</Row>}
              <Row label={type === 'Smart' ? 'Rules' : 'Devices'}>{ruleSummary(draft)}</Row>
              <Row label="Devices now">{matched.length}</Row>
            </dl>
            {type === 'Smart' && (
              <p className="mt-4 text-sm text-muted-foreground">Devices join and leave this group as their details change. Nothing targets it until you assign it in a policy.</p>
            )}
          </Card>
          {preview}
        </div>
      )}

      <PageFooter>
        <Button variant="ghost" asChild><Link to="/devices/groups">Cancel</Link></Button>
        <div className="ml-auto flex items-center gap-2">
          {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < steps.length - 1 ? (
            <Button disabled={!ready} onClick={() => setStep(step + 1)}>Continue<ArrowRight className="size-4" /></Button>
          ) : (
            <Button onClick={create}>Create group</Button>
          )}
        </div>
      </PageFooter>
    </div>
  )
}
