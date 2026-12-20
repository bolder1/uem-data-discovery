// UEM revamp → People → Directory sources. Where users and groups come from.
// One connected directory (Entra ID) with its sync health and a manual sync;
// the others are listed so admins see what's possible, but connect isn't built.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Cloud, KeyRound, RefreshCw, Server } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AuditStamp, PageHeader, StatusDot } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import { formatDateTime } from '@/lib/format'
import { directorySources, SYNC_DOT, type DirectorySource } from '@/data/people'
import { ME } from '@/data/settings'

const brandIcon = 'bg-brand/10 text-brand'
const ICONS: Record<string, LucideIcon> = { entra: Building2, google: Cloud, okta: KeyRound, ldap: Server }

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  )
}

function SourceCard({ source, onSync }: { source: DirectorySource; onSync: () => void }) {
  const Icon = ICONS[source.id] ?? Building2
  const s = source
  return (
    <Card className="gap-0 p-5 idp:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${s.connected ? brandIcon : 'bg-secondary text-muted-foreground'}`}>
            <Icon className="size-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="font-semibold text-foreground">{s.name}</h2>
            <p className="text-sm text-muted-foreground">{s.summary}</p>
          </div>
        </div>
        {s.connected ? (
          <Button variant="outline" onClick={onSync}><RefreshCw className="size-4" />Sync now</Button>
        ) : (
          <div className="flex flex-col items-end gap-1">
            <Button variant="outline" disabled>Connect</Button>
            <p className="text-xs text-muted-foreground">Available in the full product</p>
          </div>
        )}
      </div>

      {s.connected ? (
        <dl className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-4 idp:border-border-subtle">
          <Stat label="Status" value={
            <span className="inline-flex items-center gap-1.5"><StatusDot className={SYNC_DOT[s.status ?? 'Healthy']} />{s.status}</span>
          } />
          <Stat label="Last sync" value={formatDateTime(s.lastSync)} />
          <Stat label="Users synced" value={<Link to="/people/users?source=Azure+AD" className="text-primary hover:underline">{s.users}</Link>} />
          <Stat label="Groups synced" value={<Link to="/people/groups" className="text-primary hover:underline">{s.groups}</Link>} />
        </dl>
      ) : (
        <p className="mt-4 border-t pt-4 text-sm text-muted-foreground idp:border-border-subtle">Not connected</p>
      )}
      {s.connected && (
        <p className="mt-3 text-xs text-muted-foreground">{s.statusNote} · last run by {s.lastSyncBy}</p>
      )}
    </Card>
  )
}

export function DirectorySources() {
  const newTenant = useEmptyTenant()
  const [sources, setSources] = useState(directorySources)
  const [synced, setSynced] = useState<{ name: string; at: string } | null>(null)
  const shown = newTenant ? sources.map((s) => ({ id: s.id, name: s.name, summary: s.summary, connected: false })) : sources

  const sync = (id: string) => {
    const at = new Date().toISOString()
    setSources((l) => l.map((s) => (s.id === id ? { ...s, lastSync: at, lastSyncBy: ME, status: 'Healthy' } : s)))
    setSynced({ name: sources.find((s) => s.id === id)?.name ?? '', at })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'People' }, { label: 'Directory sources' }]}
        title="Directory sources"
        description="Where users and groups come from. Changes in your directory reach policies on the next sync."
      />

      {newTenant && (
        <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground idp:rounded-lg idp:border-border-subtle">
          No directory is connected yet. Until one is, users and groups stay empty and policies can only target devices.
        </p>
      )}

      {synced && !newTenant && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
          <span>{synced.name} synced.</span>
          <AuditStamp at={synced.at} by={ME} />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {shown.map((s) => <SourceCard key={s.id} source={s} onSync={() => sync(s.id)} />)}
      </div>
    </div>
  )
}
