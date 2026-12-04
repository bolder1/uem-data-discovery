// Right-side panel for choosing which catalogue apps a policy installs.
// Picks are staged here and only applied on Save, so Cancel leaves the policy alone.
import { useMemo, useState } from 'react'
import { Check, PackageSearch, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AppIcon } from '@/components/applicationManagement/AppIcon'
import { WINDOWS_APPS, type WindowsApp } from '@/data/windowsPolicySchema'
import { cn } from '@/lib/utils'

type SourceFilter = 'all' | WindowsApp['source']
const FILTERS: { id: SourceFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Store', label: 'Microsoft Store' },
  { id: 'MSI', label: 'MSI packages' },
]

export function AddAppsSheet({
  open,
  onOpenChange,
  values,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  values: string[]
  onSave: (next: string[]) => void
}) {
  const [picked, setPicked] = useState<string[]>(values)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<SourceFilter>('all')

  // Each time the panel opens, start from what the policy has now.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setPicked(values)
      setQuery('')
      setFilter('all')
    }
  }

  const q = query.trim().toLowerCase()
  const shown = useMemo(
    () =>
      WINDOWS_APPS.filter(
        (a) => (filter === 'all' || a.source === filter) && (!q || `${a.name} ${a.publisher}`.toLowerCase().includes(q)),
      ),
    [filter, q],
  )
  const count = (f: SourceFilter) => WINDOWS_APPS.filter((a) => f === 'all' || a.source === f).length
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((v) => v !== id) : [...p, id]))
  const added = picked.filter((id) => !values.includes(id)).length
  const removed = values.filter((id) => !picked.includes(id)).length
  const changed = added + removed > 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-5 py-4 text-left">
          <SheetTitle>Add apps</SheetTitle>
          <SheetDescription>Pick the apps to install on every device in this policy.</SheetDescription>
        </SheetHeader>

        <div className="space-y-3 border-b px-5 py-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by app or publisher"
              aria-label="Search apps"
              className="pl-9"
            />
          </div>
          <div role="group" aria-label="Source" className="inline-flex rounded-md border bg-background p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'rounded px-3 py-1 text-sm transition-colors',
                  filter === f.id ? 'bg-secondary font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {f.label} <span className="text-muted-foreground tabular-nums">{count(f.id)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <PackageSearch className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium">No apps match “{query}”</p>
              <p className="text-xs text-muted-foreground">Try another name or publisher.</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {shown.map((a) => {
                const on = picked.includes(a.id)
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(a.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                        on ? 'border-brand/40 bg-brand/5' : 'border-transparent hover:bg-secondary/60',
                      )}
                    >
                      <AppIcon app={{ ...a, platform: 'windows' }} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{a.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {a.publisher} · {a.source === 'Store' ? 'Microsoft Store' : 'MSI package'}
                        </span>
                      </span>
                      {values.includes(a.id) && on && <span className="shrink-0 text-xs text-muted-foreground">In policy</span>}
                      <span
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded border transition-colors',
                          on ? 'border-brand bg-brand text-white' : 'bg-background text-transparent',
                        )}
                      >
                        <Check className="size-3.5" />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <SheetFooter className="flex-row items-center justify-between gap-2 border-t px-5 py-4">
          <p className="text-sm text-muted-foreground tabular-nums">
            {picked.length} {picked.length === 1 ? 'app' : 'apps'} selected
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              disabled={!changed}
              onClick={() => {
                onSave(WINDOWS_APPS.map((a) => a.id).filter((id) => picked.includes(id)))
                onOpenChange(false)
              }}
            >
              {added > 0 && removed === 0 ? `Add ${added} ${added === 1 ? 'app' : 'apps'}` : 'Save apps'}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
