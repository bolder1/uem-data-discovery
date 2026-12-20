// UEM revamp → Settings → Organization. Tenant identity and session rules.
// Each card saves on its own (research: one giant form with a single Save at the
// bottom is a Hexnode anti-pattern — changes get lost or saved by accident).
import { useState } from 'react'
import { Building2, Globe, Lock, Pencil } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AuditStamp, PageHeader } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { ME, orgProfile, regions, residency, sessionDefaults, sessionTimeouts } from '@/data/settings'

const brandIcon = 'bg-brand/10 text-brand idp:bg-muted idp:text-muted-foreground'
type Stamp = { at: string; by: string } | null

/** The two cards that save on their own. */
export type OrgCard = 'profile' | 'session'
/** Under IDP only one Save on the page is solid: the one in the card opened first. */
export function solidSave(owner: OrgCard | null, me: OrgCard): 'default' | 'outline' {
  return owner === null || owner === me ? 'default' : 'outline'
}
/** What a card needs to know about the solid Save, and how it says it is open. */
type SaveSlot = { variant: 'default' | 'outline'; onOpen: (open: boolean) => void }

function SectionCard({ icon: Icon, title, description, action, children, footer }: {
  icon: LucideIcon; title: string; description: string; action?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode
}) {
  return (
    <Card className="gap-0 p-0 idp:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${brandIcon}`}><Icon className="size-4" /></div>
          <div className="space-y-0.5">
            <h2 className="font-semibold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="border-t px-5 py-4 idp:border-border-subtle">{children}</div>
      {footer && <div className="flex flex-wrap items-center gap-2 border-t bg-muted/30 px-5 py-3 idp:border-border-subtle idp:bg-muted">{footer}</div>}
    </Card>
  )
}

function ReadRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{value}</dd>
    </div>
  )
}

function ProfileCard({ slot }: { slot: SaveSlot }) {
  const [saved, setSaved] = useState(orgProfile)
  const [draft, setDraft] = useState(orgProfile)
  const [editing, setEditing] = useState(false)
  const [stamp, setStamp] = useState<Stamp>(null)
  const valid = draft.name.trim() && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(draft.domain.trim())

  const save = () => {
    setSaved({ ...draft, name: draft.name.trim(), domain: draft.domain.trim().toLowerCase() })
    setEditing(false)
    slot.onOpen(false)
    setStamp({ at: new Date().toISOString(), by: ME })
  }

  return (
    <SectionCard icon={Building2} title="Organization profile" description="How your tenant is named on the console, in emails and on the agent."
      action={!editing && <Button variant="outline" size="sm" onClick={() => { setDraft(saved); setEditing(true); slot.onOpen(true) }}><Pencil className="size-3.5" />Edit</Button>}
      footer={editing ? (
        <>
          <Button size="sm" variant={slot.variant} disabled={!valid} onClick={save}>Save</Button>
          <Button size="sm" variant="outline" onClick={() => { setEditing(false); slot.onOpen(false) }}>Cancel</Button>
          {!valid && <span className="text-xs text-muted-foreground">Enter a name and a domain such as acme.com.</span>}
        </>
      ) : stamp ? <AuditStamp at={stamp.at} by={stamp.by} /> : undefined}
    >
      {editing ? (
        <div className="grid max-w-xl gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="org-name">Organization name</Label>
            <Input id="org-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="org-domain">Primary domain</Label>
            <Input id="org-domain" value={draft.domain} onChange={(e) => setDraft({ ...draft, domain: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="org-region">Region shown to users</Label>
            <Select value={draft.region} onValueChange={(v) => setDraft({ ...draft, region: v as typeof draft.region })}>
              <SelectTrigger id="org-region" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Sets time zone and date formats. Where data is stored is under Data residency.</p>
          </div>
        </div>
      ) : (
        <dl className="divide-y idp:divide-border-subtle">
          <ReadRow label="Organization name" value={saved.name} />
          <ReadRow label="Primary domain" value={saved.domain} />
          <ReadRow label="Region" value={saved.region} />
        </dl>
      )}
    </SectionCard>
  )
}

function ResidencyCard() {
  return (
    <SectionCard icon={Globe} title="Data residency" description="Where your tenant's data is stored and processed.">
      <dl className="divide-y idp:divide-border-subtle">
        <ReadRow label="Data region" value={residency.region} />
        <ReadRow label="Stored in region" value={
          <ul className="list-disc space-y-0.5 pl-4">{residency.stored.map((s) => <li key={s}>{s}</li>)}</ul>
        } />
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{residency.note}</p>
    </SectionCard>
  )
}

function SessionCard({ slot }: { slot: SaveSlot }) {
  const [saved, setSaved] = useState(sessionDefaults)
  const [draft, setDraft] = useState(sessionDefaults)
  const [stamp, setStamp] = useState<Stamp>(null)
  const dirty = draft.timeout !== saved.timeout || draft.adminMfa !== saved.adminMfa
  const edit = (next: typeof draft) => {
    setDraft(next)
    slot.onOpen(next.timeout !== saved.timeout || next.adminMfa !== saved.adminMfa)
  }

  return (
    <SectionCard icon={Lock} title="Session and security" description="Applies to everyone who signs in to this console."
      footer={dirty ? (
        <>
          <Button size="sm" variant={slot.variant} onClick={() => { setSaved(draft); slot.onOpen(false); setStamp({ at: new Date().toISOString(), by: ME }) }}>Save</Button>
          <Button size="sm" variant="outline" onClick={() => { setDraft(saved); slot.onOpen(false) }}>Cancel</Button>
          <span className="text-xs text-muted-foreground">Unsaved changes</span>
        </>
      ) : stamp ? <AuditStamp at={stamp.at} by={stamp.by} /> : undefined}
    >
      <div className="grid max-w-xl gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Label htmlFor="session-timeout">Sign out after inactivity</Label>
            <p className="text-xs text-muted-foreground">Admins are signed out when idle this long.</p>
          </div>
          <Select value={draft.timeout} onValueChange={(v) => edit({ ...draft, timeout: v as typeof draft.timeout })}>
            <SelectTrigger id="session-timeout" className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{sessionTimeouts.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Label htmlFor="admin-mfa">Require MFA for admins</Label>
            <p className="text-xs text-muted-foreground">Admins without MFA are asked to set it up at next sign-in.</p>
          </div>
          <Switch id="admin-mfa" checked={draft.adminMfa} onCheckedChange={(v) => edit({ ...draft, adminMfa: v })} />
        </div>
      </div>
    </SectionCard>
  )
}

export function Organization() {
  const idp = useIsIdp()
  // Open cards in the order they were opened; the first holds the solid Save.
  const [open, setOpen] = useState<OrgCard[]>([])
  const slot = (me: OrgCard): SaveSlot => ({
    variant: idp ? solidSave(open[0] ?? null, me) : 'default',
    onOpen: (on) => setOpen((l) => (on ? (l.includes(me) ? l : [...l, me]) : l.filter((c) => c !== me))),
  })
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Settings' }, { label: 'Organization' }]}
        title="Organization"
        description="Your tenant's name, where its data lives and how admins sign in. Each section saves on its own."
      />
      <div className="grid max-w-4xl gap-6">
        <ProfileCard slot={slot('profile')} />
        <ResidencyCard />
        <SessionCard slot={slot('session')} />
      </div>
    </div>
  )
}
