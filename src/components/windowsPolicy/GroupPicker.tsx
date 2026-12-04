// Pick device groups: a searchable table on the left, the selection on the right.
import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { deviceGroups } from '@/data/directory'
import { groupName } from './policyMeta'
import { GroupIcon, GroupTypeIcon } from './GroupIcon'

export function GroupPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState('')
  const shown = deviceGroups.filter((g) => g.name.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="gap-0 overflow-hidden p-0">
        <div className="relative border-b p-3">
          <Search className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by group name" aria-label="Search by group name" className="pl-9" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Devices</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((g) => (
              <TableRow key={g.id} className="cursor-pointer" onClick={() => toggle(g.id)}>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={value.includes(g.id)} onCheckedChange={() => toggle(g.id)} aria-label={`Select ${g.name}`} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <GroupIcon id={g.id} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.criteria}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <GroupTypeIcon type={g.type} />
                    {g.type}
                  </span>
                </TableCell>
                <TableCell className="tabular-nums text-sm">{g.members.length}</TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-sm text-muted-foreground">
                  No groups match '{q.trim()}'
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      <Card className="gap-3 p-4">
        <h3 className="text-sm font-semibold">Selected ({value.length})</h3>
        {value.length === 0 ? (
          <p className="text-sm text-muted-foreground">No groups selected</p>
        ) : (
          <ul className="space-y-1.5">
            {value.map((id) => (
              <li key={id} className="flex items-center gap-2.5 rounded-md border bg-card px-2.5 py-2 text-sm">
                <GroupIcon id={id} size="sm" />
                <span className="min-w-0 flex-1 truncate">{groupName(id)}</span>
                <button
                  type="button"
                  className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  aria-label={`Remove ${groupName(id)}`}
                  onClick={() => toggle(id)}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
