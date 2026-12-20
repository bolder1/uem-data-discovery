// UEM revamp → Settings → Admins and roles. Who can change this tenant, what
// each role may do, and maker-checker: risky actions (wipe, policy delete, block
// rules) wait for a second admin. Approvals here update prototype state only.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, CircleCheck, KeyRound, MoreHorizontal, ShieldCheck, UserMinus, UsersRound, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AuditStamp, EmptyState, PageHeader, RowMenu, StatusDot } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { useEmptyTenant } from '@/lib/designVariant'
import { relTime } from '@/data/deviceActivity'
import {
  admins as seedAdmins, ME, pendingApprovals, roleDetails, roles,
  type Admin, type Approval, type MfaState,
} from '@/data/settings'

const brandIcon = 'bg-brand/10 text-brand idp:bg-muted idp:text-muted-foreground'
const MFA_DOT: Record<MfaState, string> = { On: 'bg-success-500 idp:bg-brand', 'Not set up': 'bg-warning-500 idp:bg-gray-500' }
type Stamp = { text: string; at: string } | null

function ApprovalsCard({ initial }: { initial: Approval[] }) {
  const idp = useIsIdp()
  const [required, setRequired] = useState(initial.length > 0)
  const [pending, setPending] = useState(initial)
  const [stamp, setStamp] = useState<Stamp>(null)
  const log = (text: string) => setStamp({ text, at: new Date().toISOString() })

  const decide = (a: Approval, ok: boolean) => {
    setPending((l) => l.filter((x) => x.id !== a.id))
    log(`${a.action} for ${a.target} ${ok ? 'approved' : 'rejected'}.`)
  }

  return (
    <Card className="gap-0 p-0 idp:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${brandIcon}`}><ShieldCheck className="size-4" /></div>
          <div className="space-y-0.5">
            <Label htmlFor="maker-checker" className="text-base font-semibold">Approvals</Label>
            <p className="text-sm text-muted-foreground">Require a second admin to approve: device wipe, policy delete, block rules.</p>
          </div>
        </div>
        <Switch id="maker-checker" checked={required} onCheckedChange={(v) => { setRequired(v); log(`Approvals turned ${v ? 'on' : 'off'}.`) }} />
      </div>

      {required && (
        <div className="border-t px-5 py-4 idp:border-border-subtle">
          <h3 className="mb-2 text-sm font-medium">Pending approvals</h3>
          {pending.length ? (
            <ul className="divide-y rounded-lg border idp:divide-border-subtle idp:border-border-subtle">
              {pending.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">{a.action} · {a.target}</p>
                    <p className="text-xs text-muted-foreground">Requested by {a.requestedBy} · {relTime(a.at)} · {a.reason}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => decide(a, false)}><X className="size-3.5" />Reject</Button>
                    <Button size="sm" variant={idp ? 'outline' : 'default'} onClick={() => decide(a, true)}><Check className="size-3.5" />Approve</Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><CircleCheck className="size-4" />Nothing waiting for approval.</p>
          )}
        </div>
      )}

      {stamp && (
        <div className="flex flex-wrap items-center gap-3 border-t bg-muted/30 px-5 py-3 text-sm idp:border-border-subtle idp:bg-muted">
          <span>{stamp.text}</span>
          <AuditStamp at={stamp.at} by={ME} />
        </div>
      )}
    </Card>
  )
}

function AdminsTab({ list, setList }: { list: Admin[]; setList: (fn: (l: Admin[]) => Admin[]) => void }) {
  const [removing, setRemoving] = useState<Admin | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [stamp, setStamp] = useState<Stamp>(null)
  const log = (text: string) => setStamp({ text, at: new Date().toISOString() })
  const idp = useIsIdp()
  const resetMfa = (a: Admin) => {
    setList((l) => l.map((x) => (x.id === a.id ? { ...x, mfa: 'Not set up' } : x)))
    log(`MFA reset for ${a.name}. They set it up again at next sign-in.`)
  }

  return (
    <div className="space-y-4">
      {stamp && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
          <span>{stamp.text}</span>
          <AuditStamp at={stamp.at} by={ME} />
        </div>
      )}
      <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60 idp:bg-muted">
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Last active</TableHead>
              <TableHead>MFA</TableHead>
              <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Actions</span> : 'Actions'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((a) => {
              const me = a.name === ME
              return (
                <TableRow key={a.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{a.name}{me && <span className="ml-2 text-xs font-normal text-muted-foreground">You</span>}</p>
                    <p className="text-xs text-muted-foreground">{a.email}</p>
                  </TableCell>
                  <TableCell>
                    <p>{a.role}</p>
                    {!me && a.title !== a.role && <p className="text-xs text-muted-foreground">{a.title}</p>}
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{me ? 'Now' : relTime(a.lastActive)}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={MFA_DOT[a.mfa]} />{a.mfa}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    {me ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : idp ? (
                      <RowMenu label={`Actions for ${a.name}`} items={[
                        { label: 'Reset MFA', disabled: a.mfa === 'Not set up', onSelect: () => resetMfa(a) },
                        { label: 'Remove admin', danger: true, onSelect: () => { setRemoving(a); setConfirming(true) } },
                      ]} />
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${a.name}`}><MoreHorizontal className="size-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem disabled={a.mfa === 'Not set up'} onSelect={() => resetMfa(a)}><KeyRound className="size-4" />Reset MFA</DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onSelect={() => { setRemoving(a); setConfirming(true) }}><UserMinus className="size-4" />Remove admin</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name} as an admin?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access to this console straight away. Their past actions stay in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => {
              if (!removing) return
              setList((l) => l.filter((x) => x.id !== removing.id))
              log(`${removing.name} removed as an admin.`)
              setConfirming(false)
            }}>Remove admin</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RolesTab({ list }: { list: Admin[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {roles.map((r) => {
        const d = roleDetails[r]
        const n = list.filter((a) => a.role === r).length
        return (
          <Card key={r} className="gap-3 p-5 idp:shadow-none">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-foreground">{r}</h3>
              <span className="text-xs tabular-nums text-muted-foreground">{n} {n === 1 ? 'admin' : 'admins'}</span>
            </div>
            <p className="text-sm text-muted-foreground">{d.summary}</p>
            <ul className="space-y-1 text-sm">
              {d.can.map((c) => <li key={c} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{c}</li>)}
              {d.cannot?.map((c) => <li key={c} className="flex gap-2 text-muted-foreground"><X className="mt-0.5 size-4 shrink-0" />{c}</li>)}
            </ul>
          </Card>
        )
      })}
    </div>
  )
}

export function AdminsRoles() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'roles' ? 'roles' : 'admins'
  const [seeded, setSeeded] = useState(seedAdmins)
  const list = newTenant ? seeded.filter((a) => a.name === ME) : seeded

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Settings' }, { label: 'Admins and roles' }]}
        title="Admins and roles"
        description="Who can sign in to this console, what each role can change, and which actions need a second admin."
      />

      <Tabs value={tab} onValueChange={(v) => setParams((p) => { if (v === 'roles') p.set('tab', v); else p.delete('tab'); return p }, { replace: true })}>
        <TabsList variant="line" className="border-b">
          <TabsTrigger value="admins" className="flex-none px-4">Admins{!idp && <> <span className="tabular-nums text-muted-foreground">{list.length}</span></>}</TabsTrigger>
          <TabsTrigger value="roles" className="flex-none px-4">Roles</TabsTrigger>
        </TabsList>

        <TabsContent value="admins" className="mt-5 space-y-6">
          <AdminsTab list={list} setList={setSeeded} />
          {newTenant && (
            <EmptyState icon={UsersRound} compact={idp} className={idp ? undefined : 'py-10'} title="You're the only admin"
              description="Add a second admin before you turn on approvals, so risky actions have someone to approve them. Inviting admins is available in the full product." />
          )}
          <ApprovalsCard key={newTenant ? 'new' : 'sample'} initial={newTenant ? [] : pendingApprovals} />
        </TabsContent>

        <TabsContent value="roles" className="mt-5">
          <RolesTab list={list} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
