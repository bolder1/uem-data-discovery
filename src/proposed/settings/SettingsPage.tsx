import { useEffect, useState } from 'react'
import { Navigate, NavLink, useParams } from '@/lib/router'
import { PageHeader, AuditStamp } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ADMINS, FIELDS, INTEGRATIONS, SECTIONS, sectionById, type SettingField, type SettingValue } from './sections'
import { useSettings } from './settingsContext'
import { ReviewSheet } from './ReviewSheet'
import { LeaveGuard } from './LeaveGuard'

export function SettingsPage() {
  const { section = 'general' } = useParams()
  const def = sectionById(section)
  const { draft, changes, set, discard, save, lastSaved } = useSettings()
  const [reviewing, setReviewing] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    if (!justSaved) return
    const t = setTimeout(() => setJustSaved(false), 6000)
    return () => clearTimeout(t)
  }, [justSaved])

  if (!def) return <Navigate to="/settings/general" replace />
  const fields = FIELDS.filter((f) => f.section === def.id)
  const changedIn = (id: string) => changes.some((c) => c.section === id)

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Organisation-wide settings for every device and admin." />

      <div className="grid gap-6 md:grid-cols-[13rem_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <NavLink
              key={s.id}
              to={`/settings/${s.id}`}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
                  isActive ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground',
                )
              }
            >
              {s.label}
              {changedIn(s.id) && <span className="text-xs text-muted-foreground">Edited</span>}
            </NavLink>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          {justSaved && lastSaved && <AuditStamp at={lastSaved.at} by={lastSaved.by} />}
          <Card className="gap-0 p-0">
            <div className="border-b px-6 py-4">
              <h2 className="text-base font-semibold">{def.label}</h2>
              <p className="text-sm text-muted-foreground">{def.description}</p>
            </div>
            <div className="divide-y">
              {fields.map((f) => (
                <FieldRow key={f.key} f={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />
              ))}
              {def.id === 'admins' && <AdminsTable />}
              {def.id === 'integrations' && <IntegrationRows />}
            </div>
          </Card>
        </div>
      </div>

      {changes.length > 0 && (
        <PageFooter>
          <span className="text-sm text-muted-foreground">
            {changes.length} unsaved {changes.length === 1 ? 'change' : 'changes'}
          </span>
          <Button variant="ghost" className="ml-auto" onClick={discard}>Discard</Button>
          <Button onClick={() => setReviewing(true)}>Review & save</Button>
        </PageFooter>
      )}

      <ReviewSheet
        open={reviewing}
        onOpenChange={setReviewing}
        changes={changes}
        onSave={() => {
          save()
          setReviewing(false)
          setJustSaved(true)
        }}
      />
      <LeaveGuard dirty={changes.length > 0} onDiscard={discard} />
    </div>
  )
}

function FieldRow({ f, value, onChange }: { f: SettingField; value: SettingValue | undefined; onChange: (v: SettingValue) => void }) {
  const id = `set-${f.key}`
  const label = (
    <div className="min-w-0 space-y-0.5">
      <Label htmlFor={f.kind === 'multiselect' ? undefined : id}>{f.label}</Label>
      {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
    </div>
  )
  if (f.kind === 'toggle') {
    return (
      <div className="flex items-center justify-between gap-6 px-6 py-4">
        {label}
        <Switch id={id} checked={value === true} onCheckedChange={(v) => onChange(v)} />
      </div>
    )
  }
  return (
    <div className="grid gap-3 px-6 py-4 sm:grid-cols-[1fr_minmax(0,18rem)] sm:items-start">
      {label}
      {f.kind === 'text' && <Input id={id} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />}
      {f.kind === 'number' && <NumberInput id={id} f={f} value={Number(value)} onChange={onChange} />}
      {f.kind === 'select' && (
        <Select value={String(value)} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {f.options!.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {f.kind === 'multiselect' && (
        <fieldset className="space-y-2" aria-label={f.label}>
          {f.options!.map((o) => {
            const list = Array.isArray(value) ? value : []
            const on = list.includes(o.value)
            return (
              <label key={o.value} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={on}
                  onCheckedChange={(c) => onChange(c ? [...list, o.value] : list.filter((x) => x !== o.value))}
                />
                {o.label}
              </label>
            )
          })}
        </fieldset>
      )}
    </div>
  )
}

/** Typing is free; the value is clamped to the field's range when you leave the box. */
function NumberInput({ id, f, value, onChange }: { id: string; f: SettingField; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    const n = Number(text)
    const v = Number.isFinite(n) && text.trim() !== '' ? Math.min(f.max ?? Infinity, Math.max(f.min ?? -Infinity, Math.round(n))) : value
    setText(String(v))
    if (v !== value) onChange(v)
  }
  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        inputMode="numeric"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-28 tabular-nums"
      />
      {f.unit && <span className="text-sm text-muted-foreground">{f.unit}</span>}
      {f.min !== undefined && f.max !== undefined && (
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{f.min}–{f.max}</span>
      )}
    </div>
  )
}

function AdminsTable() {
  return (
    <div className="px-6 py-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Last sign-in</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ADMINS.map((a) => (
            <TableRow key={a.email}>
              <TableCell className="font-medium">{a.name}</TableCell>
              <TableCell className="text-muted-foreground">{a.email}</TableCell>
              <TableCell><Badge variant="secondary">{a.role}</Badge></TableCell>
              <TableCell className="tabular-nums text-muted-foreground">{formatDateTime(a.lastSignIn)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">Roles are managed in your identity provider.</p>
    </div>
  )
}

function IntegrationRows() {
  return INTEGRATIONS.map((i) => (
    <div key={i.name} className="flex flex-wrap items-center gap-4 px-6 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{i.name}</p>
        <p className="text-xs text-muted-foreground">{i.detail}</p>
      </div>
      <Badge
        variant="outline"
        className={i.status === 'Connected' ? 'border-success-200 bg-success-50 text-success-700' : 'text-muted-foreground'}
      >
        {i.status}
      </Badge>
      <Button size="sm" variant="outline" disabled title="Coming soon">
        {i.status === 'Connected' ? 'Manage' : 'Set up'}
      </Button>
    </div>
  ))
}
