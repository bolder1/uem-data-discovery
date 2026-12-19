// One Windows policy: header with status, priority, groups and actions, then
// one card per configured category. Cards edit in place and save on their own;
// only one card can be open at a time.
import { useState } from 'react'
import { Link, useBlocker, useLocation, useNavigate, useParams } from '@/lib/router'
import { AlertTriangle, Bookmark, Copy, FileQuestion, MinusCircle, MoreVertical, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useConsoleVersion } from '@/lib/consoleVersion'
import { SaveAsTemplateSheet } from '@/proposed/templates/SaveAsTemplateSheet'
import { useTemplates } from '@/proposed/templates/useTemplates'
import { useToast } from '@/components/devices/shared'
import { AuditStamp, DiscardChangesDialog, DiscardDraftDialog, EmptyState, PageHeader } from '@/components/common'
import { CategoryEditor } from '@/components/windowsPolicy/CategoryEditor'
import { DeletePolicyDialog } from '@/components/windowsPolicy/DeletePolicyDialog'
import { GroupPicker } from '@/components/windowsPolicy/GroupPicker'
import { ManagedSummary } from '@/components/windowsPolicy/ManagedSummary'
import { PolicyStatusBadge } from '@/components/windowsPolicy/PolicyStatusBadge'
import { GroupIcon } from '@/components/windowsPolicy/GroupIcon'
import { groupName, WP_BASE } from '@/components/windowsPolicy/policyMeta'
import { CATEGORIES, categoryById, type CategoryId, type CategorySettings } from '@/data/windowsPolicySchema'
import { effectiveSettings, kioskAppProblem, overriddenBy, policyStatus, validateCategory } from '@/lib/windowsPolicy'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { cn } from '@/lib/utils'

interface Editing {
  cat: CategoryId
  values: CategorySettings
  /** Added from "Add category" and not saved yet: Cancel removes the card. */
  isNew: boolean
  tried: boolean
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// Keyed by id so moving between policies (e.g. an "Overridden by" link)
// starts with no card open, instead of carrying the open card across.
export function WindowsPolicyDetail() {
  const { policyId } = useParams()
  return <PolicyDetailPage key={policyId} policyId={policyId} />
}

function PolicyDetailPage({ policyId }: { policyId?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { policies, updateCategory, updatePolicy, duplicate, remove } = useWindowsPolicies()
  const policy = policies.find((p) => p.id === policyId)

  const [editing, setEditing] = useState<Editing | null>(null)
  const [askingCancel, setAskingCancel] = useState(false)
  const [removing, setRemoving] = useState<CategoryId | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [groups, setGroups] = useState<string[] | null>(null)
  const [flash, setFlash] = useState(Boolean((location.state as { justSaved?: boolean } | null)?.justSaved))
  // Proposed only: save this policy's settings as a template.
  const proposed = useConsoleVersion() === 'proposed'
  const { saveFrom } = useTemplates()
  const { toast, node: toastNode } = useToast()
  const [savingTemplate, setSavingTemplate] = useState(false)

  const cardDirty =
    !!editing && (editing.isNew || !same(editing.values, policy?.categories[editing.cat] ?? {}))
  const groupsDirty = !!groups && !!policy && !same([...groups].sort(), [...policy.groupIds].sort())
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !!policy && (cardDirty || groupsDirty) && currentLocation.pathname !== nextLocation.pathname,
  )

  if (!policy) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="This policy doesn't exist"
        description="It may have been deleted."
        action={
          <Button asChild>
            <Link to={WP_BASE}>Back to Windows Management Policies</Link>
          </Button>
        }
      />
    )
  }

  const status = policyStatus(policy)
  const overrides = overriddenBy(policy, policies)
  const kioskProblem = kioskAppProblem(policy)
  const shown = CATEGORIES.filter((c) => policy.categories[c.id] || editing?.cat === c.id)
  const unconfigured = CATEGORIES.filter((c) => !policy.categories[c.id] && editing?.cat !== c.id)

  const errors = editing ? validateCategory(categoryById(editing.cat), editing.values) : {}

  const startEdit = (cat: CategoryId, isNew = false) =>
    setEditing({ cat, values: { ...(policy.categories[cat] ?? {}) }, isNew, tried: false })

  const saveCard = () => {
    if (!editing) return
    if (Object.keys(errors).length > 0) {
      setEditing({ ...editing, tried: true })
      return
    }
    updateCategory(policy.id, editing.cat, effectiveSettings(categoryById(editing.cat), editing.values))
    setEditing(null)
    setFlash(true)
  }

  const cancelCard = () => (cardDirty && !editing?.isNew ? setAskingCancel(true) : setEditing(null))

  const saveGroups = () => {
    if (!groups) return
    updatePolicy(policy.id, { groupIds: groups })
    setGroups(null)
    setFlash(true)
  }

  const savedApps = policy.categories.appCatalog?.apps
  const context = { catalogApps: Array.isArray(savedApps) ? (savedApps as string[]) : [] }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[
          { label: 'Mobile Device Management' },
          { label: 'Windows' },
          { label: 'Policies', to: WP_BASE },
          { label: policy.name },
        ]}
        title={policy.name}
        description={policy.description || undefined}
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Policy actions" disabled={!!editing || !!groups}>
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  updatePolicy(policy.id, { enabled: !policy.enabled })
                  setFlash(true)
                }}
              >
                <Power className="size-4" />
                {policy.enabled ? 'Turn off' : 'Turn on'}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`${WP_BASE}/${duplicate(policy.id).id}`)}>
                <Copy className="size-4" />
                Duplicate
              </DropdownMenuItem>
              {proposed && (
                <DropdownMenuItem onSelect={() => setSavingTemplate(true)} disabled={Object.keys(policy.categories).length === 0}>
                  <Bookmark className="size-4" />
                  Save as template
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <Card className="gap-4 p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <PolicyStatusBadge status={status} />
          <span className="text-muted-foreground">
            Priority <span className="tabular-nums text-foreground">{policy.order}</span> of{' '}
            <span className="tabular-nums">{policies.length}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Assigned groups</span>
          {policy.groupIds.length === 0 ? (
            <span className="text-sm text-muted-foreground">None — this policy reaches no devices</span>
          ) : (
            policy.groupIds.map((id) => (
              <span key={id} className="inline-flex items-center gap-1.5 rounded-md border bg-card py-0.5 pr-2 pl-0.5 text-xs font-medium">
<GroupIcon size="sm" className="size-5 border-0 bg-transparent" />
                {groupName(id)}
              </span>
            ))
          )}
          {!groups && (
            <Button variant="ghost" size="sm" onClick={() => setGroups([...policy.groupIds])}>
              <Pencil className="size-3.5" />
              Edit groups
            </Button>
          )}
        </div>
        {groups && (
          <div className="space-y-3 border-t pt-4">
            <GroupPicker value={groups} onChange={setGroups} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setGroups(null)}>
                Cancel
              </Button>
              <Button onClick={saveGroups} disabled={!groupsDirty}>
                Save groups
              </Button>
            </div>
          </div>
        )}
      </Card>

      <AuditStamp
        at={policy.audit.at}
        by={policy.audit.by}
        className={cn('transition-shadow', flash && 'ring-2 ring-success-300')}
      />

      <div className="space-y-4">
        {shown.length === 0 && (
          <EmptyState
            icon={FileQuestion}
            title="This policy doesn't manage anything yet"
            description="Add a category to start."
            className="py-10"
          />
        )}
        {shown.map((cat) => {
          const isOpen = editing?.cat === cat.id
          const Icon = cat.icon
          const notes = overrides.filter((o) => o.categoryId === cat.id)
          return (
            <Card key={cat.id} className={cn('gap-0 p-0', isOpen && 'ring-1 ring-primary/30')}>
              <div className="flex min-h-14 items-center justify-between gap-3 border-b px-5 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="size-4 text-muted-foreground" />
                  {cat.label}
                </h2>
                {!isOpen && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" disabled={!!editing} onClick={() => startEdit(cat.id)}>
                      Edit
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={!!editing} aria-label={`${cat.label} actions`}>
                          <MoreVertical className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(cat.id)}>
                          <MinusCircle className="size-4" />
                          Remove category
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>

              <div className="space-y-4 px-5 py-4">
              {notes.map((n) => {
                const winner = policies.find((p) => p.id === n.policyId)
                return (
                  <p key={n.policyId} className="flex items-center gap-2 text-sm text-warning-700">
                    <AlertTriangle className="size-4 shrink-0" />
                    <span>
                      Overridden by{' '}
                      <Link to={`${WP_BASE}/${n.policyId}`} className="font-medium underline underline-offset-2">
                        {winner?.name ?? n.policyId}
                      </Link>{' '}
                      for this category
                    </span>
                  </p>
                )
              })}
              {cat.id === 'kiosk' && kioskProblem && !isOpen && (
                <p className="flex items-center gap-2 text-sm text-warning-700">
                  <AlertTriangle className="size-4 shrink-0" />
                  {kioskProblem}
                </p>
              )}

              {isOpen && editing ? (
                <>
                  <CategoryEditor
                    category={cat}
                    values={editing.values}
                    onChange={(values) => setEditing({ ...editing, values })}
                    errors={editing.tried ? errors : {}}
                    context={context}
                  />
                  <div className="flex justify-end gap-2 border-t pt-4">
                    <Button variant="ghost" onClick={cancelCard}>
                      Cancel
                    </Button>
                    <Button onClick={saveCard}>Save {cat.label}</Button>
                  </div>
                </>
              ) : (
                <ManagedSummary category={cat} values={policy.categories[cat.id] ?? {}} />
              )}
              </div>
            </Card>
          )
        })}

        {unconfigured.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={!!editing}>
                <Plus className="size-4" />
                Add category
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {unconfigured.map((c) => (
                <DropdownMenuItem key={c.id} onSelect={() => startEdit(c.id, true)}>
                  <c.icon className="size-4" />
                  {c.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <DiscardChangesDialog
        open={askingCancel}
        onKeep={() => setAskingCancel(false)}
        onDiscard={() => {
          setAskingCancel(false)
          setEditing(null)
        }}
      />
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {removing ? categoryById(removing).label : ''} from this policy?
            </AlertDialogTitle>
            <AlertDialogDescription>Its settings are deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (removing) updateCategory(policy.id, removing, null)
                setRemoving(null)
                setFlash(true)
              }}
            >
              Remove category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <DeletePolicyDialog
        policy={deleting ? policy : null}
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setEditing(null)
          setGroups(null)
          remove(policy.id)
          navigate(WP_BASE)
        }}
      />
      <DiscardDraftDialog blocker={blocker} title="Discard unsaved changes?" />
      {proposed && (
        <SaveAsTemplateSheet
          open={savingTemplate}
          onOpenChange={setSavingTemplate}
          defaultName={policy.name}
          what="policy"
          onSave={(name, summary) => {
            saveFrom(name, summary || policy.description || 'Saved from a Windows policy', {
              platform: 'windows', category: 'Yours', windows: policy.categories,
            })
            setSavingTemplate(false)
            toast(`Saved “${name}” to your templates`)
          }}
        />
      )}
      {toastNode}
    </div>
  )
}
