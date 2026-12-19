// Home in the Proposed console: saved dashboards as tabs, a board of widgets, and Customize mode.
import { useEffect, useState } from 'react'
import { Copy, MoreHorizontal, Pencil, Plus, Redo2, Trash2, Undo2 } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import { cn } from '@/lib/utils'
import { Board } from './Board'
import { widgetDef } from './catalog'
import { addWidget } from './layout'
import type { Range, WidgetInstance } from './model'
import { ExpandSheet, NewDashboardSheet, WidgetStore } from './sheets'
import { THEME_OPTIONS, THEMES } from './themes'
import { useDashboards } from './useDashboards'
import { toCsv, WIDGETS } from './widgets'
import { useWidgetData, type PortalSummary } from './widgetData'

const RANGES: { value: Range; label: string }[] = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
]

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` })
  a.click()
  URL.revokeObjectURL(url)
}

export function HomePage({ portal = null, staleDays = 30 }: { portal?: PortalSummary | null; staleDays?: number }) {
  const ds = useDashboards()
  const data = useWidgetData(ds.active.range, staleDays, portal)
  const [storeOpen, setStoreOpen] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [expanded, setExpanded] = useState<WidgetInstance | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  // Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z while customizing.
  useEffect(() => {
    if (!ds.editing) return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return
      if ((e.target as HTMLElement).closest('input, textarea')) return
      e.preventDefault()
      if (e.shiftKey) ds.redo()
      else ds.undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ds])

  const theme = THEMES[ds.active.theme]
  const deletingName = ds.dashboards.find((d) => d.id === deleting)?.name

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home"
        actions={
          ds.editing ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon-sm" onClick={ds.undo} disabled={!ds.canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                <Undo2 />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={ds.redo} disabled={!ds.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                <Redo2 />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setStoreOpen(true)}>
                <Plus /> Add widget
              </Button>
              <Button variant="outline" size="sm" onClick={ds.cancel}>
                Cancel
              </Button>
              <Button size="sm" onClick={ds.commit}>
                Save layout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Select value={ds.active.range} onValueChange={(v) => ds.update((d) => ({ ...d, range: v as Range }))}>
                <SelectTrigger size="sm" className="w-36" aria-label="Time range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RANGES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={ds.beginEdit}>
                <Pencil /> Customize
              </Button>
            </div>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-1 border-b" role="tablist" aria-label="Dashboards">
        {ds.dashboards.map((d) => {
          const selected = d.id === ds.active.id
          return (
            <div key={d.id} className={cn('group -mb-px flex items-center border-b-2', selected ? 'border-brand' : 'border-transparent')}>
              {renaming === d.id ? (
                <Input
                  autoFocus
                  defaultValue={d.name}
                  aria-label="Dashboard name"
                  className="my-1 h-8 w-48"
                  onBlur={(e) => {
                    ds.rename(d.id, e.target.value)
                    setRenaming(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                    if (e.key === 'Escape') setRenaming(null)
                  }}
                />
              ) : (
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  disabled={ds.editing && !selected}
                  onClick={() => ds.setActive(d.id)}
                  className={cn(
                    'px-3 py-2.5 text-sm font-medium transition-colors disabled:opacity-40',
                    selected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {d.name}
                </button>
              )}
              {selected && !ds.editing && renaming !== d.id && (
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={`${d.name} options`} className="mr-1 flex size-6 items-center justify-center rounded text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40">
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-52">
                    <DropdownMenuItem onSelect={() => setRenaming(d.id)}>
                      <Pencil className="size-4" /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => ds.duplicate(d.id)}>
                      <Copy className="size-4" /> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Theme</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={d.theme} onValueChange={(v) => ds.update((x) => ({ ...x, theme: v as typeof d.theme }))}>
                      {THEME_OPTIONS.map(([id, t]) => (
                        <DropdownMenuRadioItem key={id} value={id}>
                          {t.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setDeleting(d.id)} disabled={ds.dashboards.length <= 1}>
                      <Trash2 className="size-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )
        })}
        {!ds.editing && (
          <Button variant="ghost" size="sm" className="ml-1 text-muted-foreground" onClick={() => setNewOpen(true)}>
            <Plus /> New dashboard
          </Button>
        )}
      </div>

      <div className={cn(theme.className, ds.active.theme !== 'default' && 'rounded-2xl p-4')}>
        <Board
          dashboard={ds.active}
          data={data}
          editing={ds.editing}
          onChange={ds.update}
          onExpand={setExpanded}
          onCsv={(w) => download(widgetDef(w.type).title, toCsv(WIDGETS[w.type].csv(data)))}
        />
      </div>

      <WidgetStore
        open={storeOpen}
        onOpenChange={setStoreOpen}
        dashboard={ds.active}
        onAdd={(type) => ds.update((d) => addWidget(d, type))}
      />
      <NewDashboardSheet
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreate={(name, layout) => {
          ds.create(name, layout)
          setNewOpen(false)
        }}
      />
      <ExpandSheet widget={expanded} data={data} onClose={() => setExpanded(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deletingName}?</AlertDialogTitle>
            <AlertDialogDescription>The dashboard and its layout are removed for you. The data it shows is not affected.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleting) ds.remove(deleting)
                setDeleting(null)
              }}
            >
              Delete dashboard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
