// Prototype only: every review switch in one floating panel, kept out of the
// product itself. Mounted above all routes (including the full-screen welcome),
// so a change shows live on whatever screen is open. Delete once designs are picked.
import { RoleGate } from './RoleGate'
import { panelSections } from '@/components/layout/devChrome'
import { ROLE } from '@/lib/roles'
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { FlaskConical, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  useHeaderDesign, useLook, useSidebarTone, type SidebarTone, useNavDesign, useOnboardingVariant, useTenantData, useWelcomeVisual,
  type HeaderDesign, type WelcomeVisual,
} from '@/lib/designVariant'
import { useRestartOnboarding } from '@/lib/useRestartOnboarding'
import { useApplyLook } from '@/lib/look'
import { useApplySidebarTone } from '@/lib/sidebarTone'

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-secondary p-1">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
            className={cn('rounded-md px-2 py-1 text-xs font-medium transition-colors',
              value === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const SIDEBAR_TONES: { value: SidebarTone; label: string; swatch: string }[] = [
  { value: 'navy', label: 'Navy (default)', swatch: '#121b31' },
  { value: 'slate', label: 'Slate', swatch: '#1e2b38' },
  { value: 'midnight', label: 'Midnight blue', swatch: '#172554' },
  { value: 'ink', label: 'Ink', swatch: '#181a1f' },
  { value: 'white', label: 'White', swatch: '#ffffff' },
  { value: 'mist', label: 'Mist', swatch: '#f6f7f9' },
]

function Swatches({ label, value, onChange }: { label: string; value: SidebarTone; onChange: (v: SidebarTone) => void }) {
  const current = SIDEBAR_TONES.find((t) => t.value === value)
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label} <span className="text-foreground">· {current?.label}</span></p>
      <div role="radiogroup" aria-label={label} className="flex gap-2">
        {SIDEBAR_TONES.map((t) => (
          <button key={t.value} type="button" role="radio" aria-checked={value === t.value} aria-label={t.label} title={t.label}
            onClick={() => onChange(t.value)} style={{ backgroundColor: t.swatch }}
            className={cn('size-8 rounded-md border border-border transition-shadow',
              value === t.value && 'ring-2 ring-primary ring-offset-2 ring-offset-background')} />
        ))}
      </div>
    </div>
  )
}

function Picker<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger size="sm" aria-label={label} className="w-full text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

const WELCOME_VISUALS: { value: WelcomeVisual; label: string }[] = [
  { value: 'showcase', label: 'v5 · Product showcase' },
  { value: 'ink', label: 'v3 · Ink line' },
  { value: 'enterprise', label: 'v4 · Enterprise, animated' },
  { value: 'flat', label: 'v2 · Flat blue' },
  { value: 'tiles', label: 'v1 · Icon tiles' },
  { value: 'map', label: 'v1 · Fleet map' },
]

const HEADERS: { value: HeaderDesign; label: string }[] = [
  { value: 'revamped', label: 'Revamped' },
  { value: 'revamped-v2', label: 'Revamped V2' },
  { value: 'classic', label: 'Classic' },
  { value: 'classic-v2', label: 'Classic V2' },
]

const SECTIONS = panelSections(ROLE)

function PrototypePanel() {
  const [open, setOpen] = useState(false)
  const [nav, setNav] = useNavDesign()
  const [look, setLook] = useLook()
  const [tone, setTone] = useSidebarTone()
  const [data, setData] = useTenantData()
  const [flow, setFlow] = useOnboardingVariant()
  const [visual, setVisual] = useWelcomeVisual()
  const [header, setHeader] = useHeaderDesign()
  const restart = useRestartOnboarding()
  const navigate = useNavigate()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* A tab on the right edge at mid-height: clear of sticky footers, toasts and page actions. */}
        <button type="button" aria-label="Prototype settings" title="Prototype settings"
          className="fixed right-0 top-1/2 z-50 flex -translate-y-1/2 items-center rounded-l-md border border-r-0 border-dashed border-foreground/25 bg-card/95 px-1.5 py-2.5 text-muted-foreground shadow-md backdrop-blur transition-colors hover:text-foreground">
          <FlaskConical className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="left" align="center" sideOffset={8} className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Prototype settings</p>
            <p className="text-xs text-muted-foreground">Not part of the product. Changes show live.</p>
          </div>
          <Button variant="ghost" size="icon" className="size-7" aria-label="Close" onClick={() => setOpen(false)}><X className="size-4" /></Button>
        </div>
        <div className="max-h-[70svh] space-y-5 overflow-y-auto p-4">
          {SECTIONS.includes('product') && <Section title="Product">
            <Segmented label="Navigation" value={nav} onChange={setNav}
              options={[{ value: 'proposed', label: 'Proposed' }, { value: 'current', label: 'Current' }]} />
            {nav === 'proposed' && (
              <Segmented label="Look" value={look} onChange={setLook}
                options={[{ value: 'current', label: 'Current' }, { value: 'idp', label: 'IDP' }]} />
            )}
            {nav === 'proposed' && look === 'idp' && <Swatches label="Sidebar colour" value={tone} onChange={setTone} />}
            <Segmented label="Tenant data" value={data} onChange={setData}
              options={[{ value: 'sample', label: 'Sample' }, { value: 'empty', label: 'New tenant' }]} />
            <Picker label="App page header" value={header} onChange={setHeader} options={HEADERS} />
          </Section>}
          <Section title="Onboarding">
            <Segmented label="Flow" value={flow} onChange={setFlow}
              options={[{ value: 'a', label: 'A · Guided' }, { value: 'b', label: 'B · Explore' }]} />
            <Picker label="Welcome picture" value={visual} onChange={setVisual} options={WELCOME_VISUALS} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" className="text-xs" onClick={() => { setOpen(false); restart() }}>
                <RotateCcw className="size-3.5" />Restart
              </Button>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => { setOpen(false); navigate('/welcome') }}>
                Open welcome
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Restart signs you in as a first-time admin on an empty tenant.</p>
          </Section>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** Root route: every screen, plus the prototype panel on top. */
export function PrototypeLayer() {
  useApplyLook()
  useApplySidebarTone()
  return (
    <>
      <RoleGate><Outlet /></RoleGate>
      {SECTIONS.length > 0 && <PrototypePanel />}
    </>
  )
}
