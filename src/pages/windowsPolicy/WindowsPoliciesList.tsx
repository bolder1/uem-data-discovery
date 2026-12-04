// Windows Management Policies — the list. Shows what each policy manages,
// who it reaches, and its priority; reorder with the arrow buttons.
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, ExternalLink, MoreVertical, Plus, Search, SearchX, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState, PageHeader } from '@/components/common'
import { PolicyStatusBadge } from '@/components/windowsPolicy/PolicyStatusBadge'
import { DeletePolicyDialog } from '@/components/windowsPolicy/DeletePolicyDialog'
import type { WindowsPolicy } from '@/data/windowsPolicySchema'
import { policyStatus } from '@/lib/windowsPolicy'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { deviceCount, groupName, managesLabels, WP_BASE } from '@/components/windowsPolicy/policyMeta'

export function WindowsPoliciesList() {
  const { policies, move, updatePolicy, duplicate, remove } = useWindowsPolicies()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [deleting, setDeleting] = useState<WindowsPolicy | null>(null)

  const shown = useMemo(
    () => policies.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())),
    [policies, q],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Mobile Device Management' }, { label: 'Windows' }, { label: 'Policies' }]}
        title="Windows Management Policies"
        description="What Windows devices enrolled in MDM are allowed to do. When two policies set the same thing on a device, the higher one in the list wins."
        actions={
          <Button onClick={() => navigate(`${WP_BASE}/new`)}>
            <Plus className="size-4" />
            Create policy
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by policy name"
          aria-label="Search by policy name"
          className="pl-9"
        />
      </div>

      <Card className="overflow-hidden p-0">
        {policies.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No policies yet"
            description="Create a policy to decide what Windows devices can do."
            action={
              <Button onClick={() => navigate(`${WP_BASE}/new`)}>
                <Plus className="size-4" />
                Create policy
              </Button>
            }
            className="border-0 py-12"
          />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={`No policies match '${q.trim()}'`}
            description="Try another name, or clear the search."
            className="border-0 py-12"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Priority</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Manages</TableHead>
                <TableHead>Assigned groups</TableHead>
                <TableHead>Devices</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16 text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((p) => {
                const labels = managesLabels(p)
                const isFirst = p.order === 1
                const isLast = p.order === policies.length
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="w-6 tabular-nums text-sm font-medium">{p.order}</span>
                        <Button variant="ghost" size="icon" className="size-7" aria-label={`Move ${p.name} up`} disabled={isFirst} onClick={() => move(p.id, 'up')}>
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-7" aria-label={`Move ${p.name} down`} disabled={isLast} onClick={() => move(p.id, 'down')}>
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link to={`${WP_BASE}/${p.id}`} className="font-medium text-foreground hover:underline">
                        {p.name}
                      </Link>
                      {p.description && <p className="max-w-xs truncate text-xs text-muted-foreground">{p.description}</p>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {labels.slice(0, 2).map((l) => (
                          <span key={l} className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                            {l}
                          </span>
                        ))}
                        {labels.length > 2 && <span className="px-1 text-xs text-muted-foreground">+{labels.length - 2}</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {p.groupIds.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <>
                          {groupName(p.groupIds[0])}
                          {p.groupIds.length > 1 && <span className="text-muted-foreground"> +{p.groupIds.length - 1}</span>}
                        </>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums text-sm">{deviceCount(p.groupIds)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={p.enabled}
                          onCheckedChange={(v) => updatePolicy(p.id, { enabled: v })}
                          aria-label={p.enabled ? `Turn off ${p.name}` : `Turn on ${p.name}`}
                        />
                        <PolicyStatusBadge status={policyStatus(p)} />
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${p.name}`}>
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => navigate(`${WP_BASE}/${p.id}`)}>
                            <ExternalLink className="size-4" />
                            Open
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => duplicate(p.id)}>
                            <Copy className="size-4" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(p)}>
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <DeletePolicyDialog
        policy={deleting}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove(deleting.id)
          setDeleting(null)
        }}
      />
    </div>
  )
}
