// UEM revamp → Settings → Integrations. What the console sends events to and
// syncs people from, grouped by job. Identity cards open Directory sources;
// connect flows for the rest aren't built in the prototype.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Cloud, KeyRound, MessageSquare, ScrollText, Send, Ticket, Webhook } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AuditStamp, PageHeader, StatusDot } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import {
  INTEGRATION_DOT, integrationGroups, integrations, ME, type Integration,
} from '@/data/settings'

const brandIcon = 'bg-brand/10 text-brand'
const ICONS: Record<string, LucideIcon> = {
  entra: Building2, google: Cloud, okta: KeyRound, splunk: ScrollText, sentinel: ScrollText, syslog: ScrollText,
  servicenow: Ticket, jira: Ticket, slack: MessageSquare, teams: MessageSquare, webhook: Webhook,
}

function IntegrationCard({ item, onTest }: { item: Integration; onTest: () => void }) {
  const Icon = ICONS[item.id] ?? Webhook
  const live = item.status !== 'Not connected'
  return (
    <Card className="gap-0 p-5 idp:shadow-none">
      <div className="flex items-start gap-3">
        <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${live ? brandIcon : 'bg-secondary text-muted-foreground'}${live && item.status !== 'Connected' ? ' idp:bg-muted idp:text-muted-foreground' : ''}`}>
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="font-semibold text-foreground">{item.name}</h3>
          <p className="text-sm text-muted-foreground">{item.summary}</p>
        </div>
      </div>
      <div className="mt-4 space-y-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={INTEGRATION_DOT[item.status]} />{item.status}</span>
        {item.detail && <p className="text-xs text-muted-foreground">{item.detail}</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4 idp:border-border-subtle">
        {item.manageTo ? (
          <Button size="sm" variant="outline" asChild><Link to={item.manageTo}>{live ? 'Manage' : 'View'}</Link></Button>
        ) : live ? (
          <Button size="sm" variant="outline" onClick={onTest}><Send className="size-3.5" />Send test event</Button>
        ) : (
          <>
            <Button size="sm" variant="outline" disabled>Connect</Button>
            <span className="text-xs text-muted-foreground">Available in the full product</span>
          </>
        )}
      </div>
    </Card>
  )
}

export function Integrations() {
  const newTenant = useEmptyTenant()
  const list = newTenant
    ? integrations.map((i) => ({ ...i, status: 'Not connected' as const, detail: undefined }))
    : integrations
  const [tested, setTested] = useState<{ name: string; at: string } | null>(null)
  const connected = list.filter((i) => i.status !== 'Not connected').length

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Settings' }, { label: 'Integrations' }]}
        title="Integrations"
        description={newTenant
          ? 'Send incidents and the audit log to the tools your team already uses. Nothing is connected yet.'
          : `Send incidents and the audit log to the tools your team already uses. ${connected} connected.`}
      />

      {tested && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
          <span>Test event sent to {tested.name}.</span>
          <AuditStamp at={tested.at} by={ME} />
        </div>
      )}

      {integrationGroups.map((g) => (
        <section key={g} className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">{g}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.filter((i) => i.group === g).map((i) => (
              <IntegrationCard key={i.id} item={i} onTest={() => setTested({ name: i.name, at: new Date().toISOString() })} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
