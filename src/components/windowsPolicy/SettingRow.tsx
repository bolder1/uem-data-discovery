// One policy setting, drawn from its schema definition. `undefined` means
// Not configured; any value means the policy manages the setting.
import { useState, type ReactNode } from 'react'
import { AlertTriangle, Check, FileKey2, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { AppIcon } from '@/components/applicationManagement/AppIcon'
import { WINDOWS_APPS, windowsApp, type SettingDef, type Value, type WindowsApp } from '@/data/windowsPolicySchema'
import { parseNumberInput } from '@/lib/windowsPolicy'
import { cn } from '@/lib/utils'

export interface SettingContext {
  /** App ids in this policy's App Catalog (for the Kiosk single-app picker). */
  catalogApps?: string[]
  /** Offered when the Kiosk picker has nothing to choose from. */
  onAddAppCatalog?: () => void
}

const ASR_RULES = [
  'Block executable content from email and webmail',
  'Block Office apps from creating child processes',
  'Block credential stealing from LSASS',
  'Block untrusted USB processes',
  'Block persistence through WMI event subscription',
  'Use advanced protection against ransomware',
]

export function SettingRow({
  setting,
  value,
  onChange,
  error,
  context,
}: {
  setting: SettingDef
  value: Value | undefined
  onChange: (v: Value | undefined) => void
  error?: string
  context?: SettingContext
}) {
  const configured = value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0)
  const inputId = `setting-${setting.id}`
  // A list of apps needs the whole width; its label sits above it.
  const wide = setting.kind === 'appList'

  return (
    <div className={cn('grid gap-x-6 gap-y-2 py-3.5', wide ? 'gap-y-3' : 'sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]')}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={inputId} className="text-sm font-medium text-foreground">
            {setting.label}
            {setting.required && <span className="ml-0.5 text-destructive">*</span>}
          </label>
          {setting.minOs === 11 && (
            <span className="rounded border px-1.5 py-px text-[11px] text-muted-foreground">Windows 11</span>
          )}
          {configured && (
            <span className="rounded-full bg-secondary px-2 py-px text-[11px] font-medium text-secondary-foreground">
              Configured
            </span>
          )}
          {wide && configured && (
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-7 px-2 text-xs text-muted-foreground"
              onClick={() => onChange(undefined)}
              aria-label={`Clear ${setting.label}`}
            >
              Remove all
            </Button>
          )}
        </div>
        {setting.help && <p className="mt-0.5 text-xs text-muted-foreground">{setting.help}</p>}
      </div>

      <div className="min-w-0 space-y-1.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <Control id={inputId} setting={setting} value={value} onChange={onChange} invalid={!!error} context={context} />
          </div>
          {configured && !wide && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 px-2 text-xs text-muted-foreground"
              onClick={() => onChange(undefined)}
              aria-label={`Clear ${setting.label}`}
            >
              Clear
            </Button>
          )}
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {configured && setting.warning && (
          <p className="flex items-start gap-1.5 text-xs text-amber-700">
            <AlertTriangle className="mt-px size-3.5 shrink-0" />
            {setting.warning}
          </p>
        )}
      </div>
    </div>
  )
}

function Control({
  id,
  setting,
  value,
  onChange,
  invalid,
  context,
}: {
  id: string
  setting: SettingDef
  value: Value | undefined
  onChange: (v: Value | undefined) => void
  invalid: boolean
  context?: SettingContext
}) {
  const options = setting.options ?? []
  const list = Array.isArray(value) ? value : []

  switch (setting.kind) {
    case 'toggle':
      return (
        <div id={id} role="group" aria-label={setting.label} className="inline-flex rounded-md border bg-background p-0.5">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={value === o.value}
              onClick={() => onChange(o.value)}
              className={cn(
                'rounded px-3 py-1 text-sm transition-colors',
                value === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )

    case 'select': {
      // The Kiosk app picker only offers apps already in this policy's App Catalog.
      const isKioskApp = setting.id === 'app' && context?.catalogApps !== undefined
      const shown = isKioskApp ? options.filter((o) => context!.catalogApps!.includes(o.value)) : options
      if (isKioskApp && shown.length === 0) {
        return (
          <div className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
            Add an app to App Catalog first.{' '}
            {context?.onAddAppCatalog && (
              <button type="button" className="font-medium text-primary hover:underline" onClick={context.onAddAppCatalog}>
                Add App Catalog
              </button>
            )}
          </div>
        )
      }
      return (
        <Select value={typeof value === 'string' ? value : ''} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
            <SelectValue placeholder="Not configured" />
          </SelectTrigger>
          <SelectContent>
            {shown.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {setting.id === 'app' && windowsApp(o.value) && <AppIcon app={{ ...windowsApp(o.value)!, platform: 'windows' }} size="xs" />}
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }

    case 'multiselect':
      return (
        <div id={id} role="group" aria-label={setting.label} className="flex flex-wrap gap-1.5">
          {options.map((o) => {
            const on = list.includes(o.value)
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? list.filter((v) => v !== o.value) : [...list, o.value])}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-xs transition-colors',
                  on ? 'border-brand/40 bg-brand/5 font-medium text-brand' : 'text-muted-foreground hover:bg-accent',
                )}
              >
                {o.label}
              </button>
            )
          })}
        </div>
      )

    case 'number':
      return <NumberInput id={id} setting={setting} value={value} onChange={onChange} invalid={invalid} />

    case 'time':
      return (
        <Input
          id={id}
          type="time"
          className="w-36"
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value || undefined)}
        />
      )

    case 'checkbox':
      return (
        <div className="flex h-8 items-center gap-2">
          <Checkbox id={id} checked={value === true} onCheckedChange={(c) => onChange(c === true)} />
          <span className="text-sm text-muted-foreground">{value === undefined ? 'Not configured' : value ? 'On' : 'Off'}</span>
        </div>
      )

    case 'chips':
      return <ChipsInput id={id} values={list} onChange={(v) => onChange(v)} placeholder="Type and press Enter" />

    case 'text':
      return (
        <Input
          id={id}
          aria-invalid={invalid}
          value={typeof value === 'string' ? value : ''}
          placeholder="Not configured"
          onChange={(e) => onChange(e.target.value)}
        />
      )

    case 'appList':
      return <AppList id={id} values={list} onChange={(v) => onChange(v)} />

    case 'ruleList':
      return (
        <PickList
          id={id}
          values={list}
          choices={ASR_RULES}
          addLabel="Add rule"
          onChange={(v) => onChange(v)}
        />
      )

    case 'certList':
      return (
        <ItemList
          id={id}
          values={list}
          icon={<FileKey2 className="size-4 text-muted-foreground" />}
          empty="No certificates yet"
          onAdd={() => onChange([...list, `certificate-${list.length + 1}.pfx`])}
          addLabel="Add certificate"
          onChange={(v) => onChange(v)}
        />
      )
  }
}

function NumberInput({
  id,
  setting,
  value,
  onChange,
  invalid,
}: {
  id: string
  setting: SettingDef
  value: Value | undefined
  onChange: (v: Value | undefined) => void
  invalid: boolean
}) {
  // A bad entry is passed up as its raw text so validateCategory can flag it.
  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        inputMode="numeric"
        aria-invalid={invalid}
        className="w-28 tabular-nums"
        placeholder="—"
        value={value === undefined ? '' : String(value)}
        onChange={(e) => {
          const r = parseNumberInput(e.target.value, setting.min ?? 0, setting.max)
          onChange(r.error ? e.target.value : r.value)
        }}
      />
      {setting.unit && <span className="text-sm text-muted-foreground">{setting.unit}</span>}
    </div>
  )
}

function ChipsInput({
  id,
  values,
  onChange,
  placeholder,
}: {
  id: string
  values: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const t = draft.trim()
    if (t && !values.includes(t)) onChange([...values, t])
    setDraft('')
  }
  return (
    <div className="space-y-2">
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
              {v}
              <button type="button" className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
        }}
        onBlur={add}
      />
    </div>
  )
}

function AppList({ id, values, onChange }: { id: string; values: string[]; onChange: (v: string[]) => void }) {
  const added = values.map(windowsApp).filter((a): a is WindowsApp => !!a)
  const remove = (appId: string) => onChange(values.filter((v) => v !== appId))
  const empty = added.length === 0

  // One tree for both states, so the picker stays open while the first app lands.
  return (
    <div
      id={id}
      className={cn(empty ? 'flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center' : 'space-y-3')}
    >
      {empty ? (
        <>
          <div className="flex -space-x-2">
            {WINDOWS_APPS.slice(0, 4).map((a) => (
              <AppIcon key={a.id} app={{ ...a, platform: 'windows' }} size="sm" className="rounded-md ring-2 ring-card" />
            ))}
          </div>
          <div>
            <p className="text-sm font-medium">No apps yet</p>
            <p className="text-xs text-muted-foreground">Pick Store apps or MSI packages to install on every device in this policy.</p>
          </div>
        </>
      ) : (
        <ul className="divide-y rounded-lg border">
          {added.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2.5">
              <AppIcon app={{ ...a, platform: 'windows' }} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.name}</p>
                <p className="truncate text-xs text-muted-foreground">{a.publisher}</p>
              </div>
              <SourceTag source={a.source} />
              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => remove(a.id)} aria-label={`Remove ${a.name}`}>
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AddAppsPicker values={values} onChange={onChange} />
    </div>
  )
}

function SourceTag({ source }: { source: WindowsApp['source'] }) {
  return (
    <span className="shrink-0 rounded border px-1.5 py-px text-[11px] font-medium text-muted-foreground">
      {source === 'Store' ? 'Microsoft Store' : 'MSI package'}
    </span>
  )
}

// Searchable list of every catalogue app. Ticking adds, unticking removes, and
// the popover stays open so several apps can be picked in one go.
function AddAppsPicker({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = WINDOWS_APPS.filter((a) => !q || `${a.name} ${a.publisher}`.toLowerCase().includes(q))
  const toggle = (appId: string) =>
    onChange(values.includes(appId) ? values.filter((v) => v !== appId) : [...values, appId])

  return (
    <Popover onOpenChange={(o) => !o && setQuery('')}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" />
          Add apps
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[360px] p-0">
        <div className="border-b p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search apps" className="h-8 pl-8" aria-label="Search apps" />
          </div>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1">
          {shown.map((a) => {
            const on = values.includes(a.id)
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => toggle(a.id)}
                  aria-pressed={on}
                  className={cn('flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent', on && 'bg-brand/5')}
                >
                  <AppIcon app={{ ...a, platform: 'windows' }} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.publisher} · {a.source}
                    </p>
                  </div>
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full border', on ? 'border-brand bg-brand text-white' : 'text-transparent')}>
                    <Check className="size-3" />
                  </span>
                </button>
              </li>
            )
          })}
          {shown.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted-foreground">No apps match “{query}”</li>}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function PickList({
  id,
  values,
  choices,
  addLabel,
  onChange,
}: {
  id: string
  values: string[]
  choices: string[]
  addLabel: string
  onChange: (v: string[]) => void
}) {
  const left = choices.filter((c) => !values.includes(c))
  return (
    <div className="space-y-2">
      <ItemList id={id} values={values} empty="None added" onChange={onChange} />
      {left.length > 0 && (
        <Select value="" onValueChange={(v) => onChange([...values, v])}>
          <SelectTrigger className="w-full" aria-label={addLabel}>
            <SelectValue placeholder={addLabel} />
          </SelectTrigger>
          <SelectContent>
            {left.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

function ItemList({
  id,
  values,
  empty,
  icon,
  onAdd,
  addLabel,
  onChange,
}: {
  id: string
  values: string[]
  empty: string
  icon?: ReactNode
  onAdd?: () => void
  addLabel?: string
  onChange: (v: string[]) => void
}) {
  return (
    <div id={id} className="space-y-2">
      {values.length === 0 ? (
        <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {values.map((v) => (
            <li key={v} className="flex items-center justify-between gap-3 px-3 py-1.5 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                {icon}
                <span className="truncate">{v}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => onChange(values.filter((x) => x !== v))}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {onAdd && (
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="size-3.5" />
          {addLabel}
        </Button>
      )}
    </div>
  )
}
