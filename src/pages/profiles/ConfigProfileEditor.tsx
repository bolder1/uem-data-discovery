// Building blocks of the configuration profile builder (ConfigProfileEditorV2):
// the setting categories and icons, the editors for each setting shape
// (toggle / list / group) and the target picker sheet.
import { useState } from 'react'
import {
  Plus, Search, Trash2, X,
  FileBadge, Airplay, Printer, Calendar, Signal, FileKey, Eye, Contact, FolderTree, Server,
  Globe, Type, LayoutGrid, MonitorSmartphone, MessageSquareText, Mail, Activity, Bell,
  KeyRound, Route, Repeat, Ban, BadgeCheck, Fingerprint, Tv, ShieldHalf, Filter, Link,
  Wifi, Settings2, type LucideIcon,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { EmptyState } from '@/components/common'
import { cn } from '@/lib/utils'
import {
  deviceGroups, targetDevices,
  type Payload, type PayloadField,
} from '@/data/profiles'

/** The rail's groups. Every payload key appears exactly once. */
export const CATEGORIES: [string, string[]][] = [
  ['Security', ['passcode', 'restrictions', 'lockmsg', 'kiosk', 'advanced']],
  ['Network', ['wifi', 'vpn', 'proxy', 'dns', 'cellular', 'relay', 'netusage', 'webfilter']],
  ['Certificates', ['acme', 'certificate', 'scep', 'ct']],
  ['Accounts', ['mail', 'caldav', 'carddav', 'directory', 'sso', 'domains']],
  ['Device & apps', ['homescreen', 'notifications', 'webclips', 'airplay', 'airprint', 'tvremote', 'font']],
]

export const ICONS: Record<string, LucideIcon> = {
  acme: FileBadge, airplay: Airplay, airprint: Printer, caldav: Calendar, cellular: Signal,
  certificate: FileKey, ct: Eye, carddav: Contact, directory: FolderTree, dns: Server,
  domains: Globe, font: Type, homescreen: LayoutGrid, kiosk: MonitorSmartphone,
  lockmsg: MessageSquareText, mail: Mail, netusage: Activity, notifications: Bell,
  passcode: KeyRound, proxy: Route, relay: Repeat, restrictions: Ban, scep: BadgeCheck,
  sso: Fingerprint, tvremote: Tv, vpn: ShieldHalf, webfilter: Filter, webclips: Link,
  wifi: Wifi, advanced: Settings2,
}

/** One added entry of a list-shaped payload (a Wi-Fi network, a passcode rule…). */
export interface Entry { name: string }

function PayloadHeader({ payload, right }: { payload: Payload; right?: React.ReactNode }) {
  const Icon = ICONS[payload.key] ?? Settings2
  return (
    <div className="mb-6 flex items-start justify-between gap-4 border-b pb-4">
      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icon className="size-5" /></span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{payload.label}</h2>
          <p className="max-w-xl text-sm text-muted-foreground">{payload.blurb}</p>
        </div>
      </div>
      {right}
    </div>
  )
}

export function TogglePayload({ payload, on, setOn }: { payload: Payload; on: boolean; setOn: (v: boolean) => void }) {
  return (
    <>
      <PayloadHeader payload={payload} right={<Switch checked={on} onCheckedChange={setOn} aria-label={`Turn on ${payload.label}`} />} />
      <fieldset disabled={!on} className={cn('space-y-5 transition-opacity', !on && 'opacity-50')}>
        {(payload.fields ?? []).map((f) => <FieldRow key={f.label} field={f} />)}
      </fieldset>
    </>
  )
}

export function ListPayload({ payload, items, setItems }: { payload: Payload; items: Entry[]; setItems: (i: Entry[]) => void }) {
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PayloadHeader
        payload={payload}
        right={items.length > 0 && <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" />Add</Button>}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Plus}
          title={`No ${payload.label.toLowerCase()} configured`}
          description="Nothing from this payload is sent to devices until you add one."
          action={<Button onClick={() => setAdding(true)}><Plus className="size-4" />Add {payload.label.toLowerCase()}</Button>}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-16 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((it, i) => (
              <TableRow key={i}>
                <TableCell className="font-medium">{it.name}</TableCell>
                <TableCell className="text-center">
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${it.name}`} onClick={() => setItems(items.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {adding && <AddEntrySheet payload={payload} onClose={() => setAdding(false)} onAdd={(e) => { setItems([...items, e]); setAdding(false) }} />}
    </>
  )
}

function AddEntrySheet({ payload, onClose, onAdd }: { payload: Payload; onClose: () => void; onAdd: (e: Entry) => void }) {
  const [name, setName] = useState('')
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-4 text-left">
          <SheetTitle className="text-lg">Add {payload.label.toLowerCase()}</SheetTitle>
          <SheetDescription>{payload.blurb}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
          <div className="space-y-1.5">
            <Label htmlFor="entry-name">Name<span className="text-destructive">*</span></Label>
            <Input id="entry-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {(payload.fields ?? []).map((f) => <FieldRow key={f.label} field={f} stacked />)}
          </div>
          {!payload.fields && <p className="text-sm text-muted-foreground">Detailed settings for this payload come next.</p>}
        </div>
        <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-3">
          <Button variant="outline" onClick={onClose}><X className="size-4" />Cancel</Button>
          <Button disabled={!name.trim()} onClick={() => onAdd({ name: name.trim() })}><Plus className="size-4" />Add</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export function GroupPayload({ payload, on, setOn }: { payload: Payload; on: boolean; setOn: (v: boolean) => void }) {
  return (
    <>
      <PayloadHeader payload={payload} right={<Switch checked={on} onCheckedChange={setOn} aria-label={`Turn on ${payload.label}`} />} />
      <div className="grid gap-3 sm:grid-cols-2">
        {payload.children?.map((c) => (
          <Card key={c} className={cn('flex-row items-center justify-between gap-3 px-4 py-3', !on && 'opacity-50')}>
            <span className="text-sm font-medium">{c}</span>
            <Button variant="outline" size="sm" disabled={!on}>Configure</Button>
          </Card>
        ))}
      </div>
    </>
  )
}

/** One setting: label + OS badge on the left, control on the right. */
function FieldRow({ field, stacked }: { field: PayloadField; stacked?: boolean }) {
  const [value, setValue] = useState<string>(field.kind === 'allowdeny' ? 'Allow' : field.kind === 'yesno' ? 'No' : field.options?.[0] ?? '')
  const label = (
    <div className="flex flex-wrap items-center gap-2">
      <Label className="text-sm">{field.label}{field.required && <span className="text-destructive">*</span>}</Label>
      {field.since && <span className="rounded border px-1.5 text-[11px] text-muted-foreground">{field.since}</span>}
    </div>
  )
  const control = (() => {
    switch (field.kind) {
      case 'select':
        return (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{field.options?.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
          </Select>
        )
      case 'yesno':
      case 'allowdeny': {
        const opts = field.kind === 'yesno' ? ['Yes', 'No'] : ['Allow', 'Deny']
        return (
          <div className="inline-flex rounded-md border p-0.5" role="radiogroup" aria-label={field.label}>
            {opts.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => setValue(o)}
                className={cn('rounded px-3 py-1 text-sm transition-colors', value === o ? 'bg-brand/10 font-medium text-brand' : 'text-muted-foreground hover:bg-secondary')}>
                {o}
              </button>
            ))}
          </div>
        )
      }
      case 'number':
        return <Input type="number" min={0} placeholder={field.placeholder} className="w-full" />
      case 'chips':
        return <Input placeholder={field.placeholder ? `${field.placeholder}, …` : 'Comma-separated'} className="w-full" />
      default:
        return <Input placeholder={field.placeholder} className="w-full" />
    }
  })()

  if (stacked) return <div className="space-y-1.5">{label}{control}</div>
  return (
    <div className="grid items-center gap-2 sm:grid-cols-[1fr_minmax(0,320px)] sm:gap-6">
      {label}
      <div className="sm:justify-self-end sm:w-full">{control}</div>
    </div>
  )
}

export function TargetPicker({ side, taken, onClose, onAdd }: { side: string; taken: string[]; onClose: () => void; onAdd: (t: string[]) => void }) {
  const [tab, setTab] = useState<'groups' | 'devices'>('groups')
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const source = (tab === 'groups' ? deviceGroups : targetDevices).filter((t) => !taken.includes(t) && t.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (t: string, on: boolean) => setPicked((p) => (on ? [...p, t] : p.filter((x) => x !== t)))

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-4 text-left">
          <SheetTitle className="text-lg">Add targets · {side === 'included' ? 'Included' : 'Excluded'}</SheetTitle>
          <SheetDescription>Pick device groups or individual devices.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 border-b px-6 py-3">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList variant="line">
              <TabsTrigger value="groups">Device groups</TabsTrigger>
              <TabsTrigger value="devices">Devices</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="pl-9" aria-label="Search targets" />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {source.map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-secondary">
              <Checkbox checked={picked.includes(t)} onCheckedChange={(v) => toggle(t, v === true)} />
              {t}
            </label>
          ))}
          {!source.length && <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nothing left to add.</p>}
        </div>
        <SheetFooter className="flex-row items-center justify-end gap-2 border-t px-6 py-3">
          <span className="mr-auto text-sm tabular-nums text-muted-foreground">{picked.length} selected</span>
          <Button variant="outline" onClick={onClose}><X className="size-4" />Cancel</Button>
          <Button disabled={!picked.length} onClick={() => onAdd(picked)}><Plus className="size-4" />Add</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
