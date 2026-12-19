import type { ReactNode } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import {
  ACCENTS,
  DATE_FORMATS,
  PAGE_SIZES,
  START_PAGES,
  TEXT_SIZES,
  formatDate,
  useAppearance,
  type AccentId,
  type Appearance,
} from './appearance'

const TIME_ZONES = ['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Singapore']

/** Changes apply as they are made and are kept in this browser. No save step. */
export function AppearancePage() {
  const [a, set, reset] = useAppearance()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appearance"
        description="How the console looks for you, in this browser."
        actions={
          <Button variant="outline" onClick={reset}>
            Reset to defaults
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs defaultValue="theme" className="gap-5">
          <TabsList>
            <TabsTrigger value="theme">Theme</TabsTrigger>
            <TabsTrigger value="display">Display</TabsTrigger>
            <TabsTrigger value="accessibility">Accessibility</TabsTrigger>
            <TabsTrigger value="tables">Tables</TabsTrigger>
            <TabsTrigger value="region">Region</TabsTrigger>
          </TabsList>

          <TabsContent value="theme" className="space-y-4">
            <Field label="Mode">
              <Choices
                value={a.mode}
                onChange={(mode) => set({ mode })}
                options={[
                  { value: 'light', label: 'Light', icon: <Sun className="size-4" /> },
                  { value: 'dark', label: 'Dark', icon: <Moon className="size-4" /> },
                  { value: 'system', label: 'Match system', icon: <Monitor className="size-4" /> },
                ]}
              />
            </Field>
            <Field label="Accent colour">
              <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-2">
                {(Object.keys(ACCENTS) as AccentId[]).map((id) => {
                  const on = a.accent === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set({ accent: id })}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                        on ? 'border-brand/40 bg-brand/5 text-foreground' : 'text-muted-foreground hover:bg-secondary',
                      )}
                    >
                      <span className="flex size-4 items-center justify-center rounded-full" style={{ background: `hsl(${ACCENTS[id].hsl})` }}>
                        {on && <Check className="size-3 text-white" />}
                      </span>
                      {ACCENTS[id].label}
                    </button>
                  )
                })}
              </div>
            </Field>
            <Field label="Sidebar">
              <Choices
                value={a.sidebar}
                onChange={(sidebar) => set({ sidebar })}
                options={[
                  { value: 'light', label: 'Plain' },
                  { value: 'tinted', label: 'Tinted with the accent' },
                ]}
              />
            </Field>
          </TabsContent>

          <TabsContent value="display" className="space-y-4">
            <Field label="Density">
              <Choices
                value={a.density}
                onChange={(density) => set({ density })}
                options={[
                  { value: 'comfortable', label: 'Comfortable' },
                  { value: 'compact', label: 'Compact' },
                ]}
              />
            </Field>
            <Field label="Text size">
              <Choices
                value={String(a.textSize)}
                onChange={(v) => set({ textSize: Number(v) as Appearance['textSize'] })}
                options={TEXT_SIZES.map((s) => ({ value: String(s), label: `${s} px${s === 14 ? ' (default)' : ''}` }))}
              />
            </Field>
            <Field label="Corners">
              <Choices
                value={a.corners}
                onChange={(corners) => set({ corners })}
                options={[
                  { value: 'rounded', label: 'Rounded' },
                  { value: 'square', label: 'Square' },
                ]}
              />
            </Field>
          </TabsContent>

          <TabsContent value="accessibility" className="space-y-1">
            <Card className="gap-0 divide-y py-0">
              <Toggle label="Reduce motion" help="Turns off transitions and animations." checked={a.reduceMotion} onChange={(reduceMotion) => set({ reduceMotion })} />
              <Toggle label="Higher contrast" help="Darker secondary text and borders." checked={a.highContrast} onChange={(highContrast) => set({ highContrast })} />
              <Toggle label="Underline links" checked={a.underlineLinks} onChange={(underlineLinks) => set({ underlineLinks })} />
              <Toggle
                label="Colour-blind safe status colours"
                help="Blue for good and orange for bad, instead of green and red."
                checked={a.safeStatus}
                onChange={(safeStatus) => set({ safeStatus })}
              />
            </Card>
          </TabsContent>

          <TabsContent value="tables" className="space-y-4">
            <Field label="Rows per page">
              <Choices
                value={String(a.pageSize)}
                onChange={(v) => set({ pageSize: Number(v) as Appearance['pageSize'] })}
                options={PAGE_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
              />
            </Field>
            <Card className="gap-0 py-0">
              <Toggle label="Striped rows" checked={a.striped} onChange={(striped) => set({ striped })} />
            </Card>
          </TabsContent>

          <TabsContent value="region" className="space-y-4">
            <Field label="Time zone">
              <Pick value={a.timeZone} onChange={(timeZone) => set({ timeZone })} options={TIME_ZONES.map((z) => ({ value: z, label: z.replace('_', ' ') }))} />
            </Field>
            <Field label="Date format">
              <Pick
                value={a.dateFormat}
                onChange={(v) => set({ dateFormat: v as Appearance['dateFormat'] })}
                options={DATE_FORMATS.map((f) => ({ value: f, label: formatDate(new Date('2026-12-19T10:00:00Z'), { dateFormat: f, timeZone: 'UTC' }) }))}
              />
            </Field>
            <Field label="Start page">
              <Pick value={a.startPage} onChange={(startPage) => set({ startPage })} options={START_PAGES.map((s) => ({ value: s.value, label: s.label }))} />
            </Field>
          </TabsContent>
        </Tabs>

        <Preview />
      </div>
    </div>
  )
}

/** A small sample of the console drawn with the current choices. */
function Preview() {
  return (
    <aside aria-label="Preview" className="space-y-3 lg:sticky lg:top-4 lg:self-start">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</p>
      <Card className="gap-4 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Devices</p>
          <Button size="sm">Add device</Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              ['Finance Mac', 'Compliant', 'bg-success'],
              ['Priya’s iPhone', 'At risk', 'bg-warning'],
              ['Kiosk iPad 4', 'Not compliant', 'bg-danger'],
            ].map(([name, status, dot]) => (
              <TableRow key={name}>
                <TableCell className="font-medium">{name}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <span className={cn('size-2 rounded-full', dot)} />
                    {status}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <a href="#preview" onClick={(e) => e.preventDefault()} className="text-sm text-primary">
          View all devices
        </a>
      </Card>
    </aside>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>
      {children}
    </div>
  )
}

function Choices<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: ReactNode }[]
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
              on ? 'border-brand/40 bg-brand/5 text-brand' : 'text-muted-foreground hover:bg-secondary',
            )}
          >
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-4 px-4 py-3">
      <span className="flex-1">
        <span className="block text-sm font-medium">{label}</span>
        {help && <span className="block text-xs text-muted-foreground">{help}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  )
}

function Pick({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-72">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
