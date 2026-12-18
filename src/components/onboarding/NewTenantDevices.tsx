// Devices on a brand-new tenant: the PCs going through onboarding, with their
// status. A PC is a device only once approved; until then it shows as a request.
import { Link } from 'react-router-dom'
import { Monitor, Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, PageHeader, StatusDot } from '@/components/common'
import { formatDateTime } from '@/lib/format'
import { useOnboarding, onboardingActions } from '@/lib/useOnboarding'
import { pendingRequests } from '@/lib/onboarding'
import { requestStatus } from './meta'

export function NewTenantDevices() {
  const s = useOnboarding()
  const rows = [...s.requests].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.at.localeCompare(a.at))
  const waiting = pendingRequests(s).length
  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={[{ label: 'Devices' }, { label: 'All devices' }]}
        title="Devices"
        description={rows.length ? `${rows.filter((r) => r.status === 'approved').length} enrolled · ${waiting} waiting for approval` : 'Every device you manage, once it’s enrolled and approved.'}
        actions={rows.length > 0 && <Button asChild><Link to="/devices/enroll"><Plus className="size-4" />Enroll devices</Link></Button>}
      />
      {rows.length === 0 ? (
        <Card className="py-0">
          <EmptyState icon={Monitor} title="No devices yet"
            description="A PC appears here after it installs the agent, enters your token key and you approve it."
            action={<Button asChild><Link to="/devices/enroll">Enroll a device</Link></Button>} />
        </Card>
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Operating system</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Asked</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const st = requestStatus(r)
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.device}</TableCell>
                    <TableCell>{r.os}</TableCell>
                    <TableCell>{r.user}</TableCell>
                    <TableCell><span className="inline-flex items-center gap-1.5"><StatusDot className={st.dot} />{st.label}</span></TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">{formatDateTime(r.at)}</TableCell>
                    <TableCell className="text-center">
                      {r.status === 'pending' ? (
                        <div className="inline-flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => onboardingActions.reject(r.id)}>Reject</Button>
                          <Button size="sm" onClick={() => onboardingActions.approve(r.id)}>Approve</Button>
                        </div>
                      ) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
