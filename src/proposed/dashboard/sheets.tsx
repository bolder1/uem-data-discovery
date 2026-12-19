// The Home page's side sheets: add a widget, start a dashboard, and look at one widget full size.
import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { CATALOG, widgetDef, type WidgetCategory, type WidgetType } from './catalog'
import { LAYOUTS, type LayoutDef } from './layouts'
import type { Dashboard, WidgetInstance } from './model'
import { WIDGETS } from './widgets'
import type { WidgetData } from './widgetData'

export function WidgetStore({
  open,
  onOpenChange,
  dashboard,
  onAdd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  dashboard: Dashboard
  onAdd: (type: WidgetType) => void
}) {
  const [q, setQ] = useState('')
  const onBoard = useMemo(() => new Set(dashboard.rows.flatMap((r) => r.columns.flatMap((c) => c.widgets.map((w) => w.type)))), [dashboard])
  const matches = CATALOG.filter((w) => `${w.title} ${w.description} ${w.category}`.toLowerCase().includes(q.trim().toLowerCase()))
  const groups = [...new Set(matches.map((w) => w.category))] as WidgetCategory[]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Add widget</SheetTitle>
          <SheetDescription>Widgets go at the end of the dashboard. Move them in Customize.</SheetDescription>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search widgets" className="pl-8" aria-label="Search widgets" />
          </div>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {groups.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No widgets match “{q}”.</p>}
          {groups.map((g) => (
            <section key={g} className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{g}</h3>
              <ul className="space-y-2">
                {matches
                  .filter((w) => w.category === g)
                  .map((w) => (
                    <li key={w.type} className="flex items-start gap-3 rounded-lg border bg-card p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{w.title}</p>
                        <p className="text-xs text-muted-foreground">{w.description}</p>
                        {onBoard.has(w.type) && <p className="mt-1 text-xs text-muted-foreground">On this dashboard</p>}
                      </div>
                      <Button size="sm" variant="outline" onClick={() => onAdd(w.type)} aria-label={`Add ${w.title}`}>
                        <Plus /> Add
                      </Button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function NewDashboardSheet({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string, layout: LayoutDef['id']) => void
}) {
  const [name, setName] = useState('')
  const [layout, setLayout] = useState<LayoutDef['id']>('fleet')
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setName('')
      }}
    >
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>New dashboard</SheetTitle>
          <SheetDescription>Start from a layout. You can change everything after.</SheetDescription>
        </SheetHeader>
        <form
          id="new-dashboard"
          className="flex-1 space-y-5 overflow-y-auto px-4"
          onSubmit={(e) => {
            e.preventDefault()
            onCreate(name, layout)
            setName('')
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="dash-name">Name</Label>
            <Input id="dash-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={LAYOUTS.find((l) => l.id === layout)?.name} autoFocus />
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-1.5 text-sm font-medium">Layout</legend>
            {LAYOUTS.map((l) => (
              <label
                key={l.id}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                  layout === l.id ? 'border-brand/40 bg-brand/5' : 'hover:bg-secondary/50',
                )}
              >
                <input type="radio" name="layout" value={l.id} checked={layout === l.id} onChange={() => setLayout(l.id)} className="mt-1 accent-[hsl(var(--brand))]" />
                <span>
                  <span className="block text-sm font-medium">{l.name}</span>
                  <span className="block text-xs text-muted-foreground">{l.description}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </form>
        <SheetFooter className="border-t">
          <Button type="submit" form="new-dashboard">
            Create dashboard
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export function ExpandSheet({ widget, data, onClose }: { widget: WidgetInstance | null; data: WidgetData; onClose: () => void }) {
  const def = widget ? widgetDef(widget.type) : null
  return (
    <Sheet open={widget !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col sm:max-w-2xl">
        {widget && def && (
          <>
            <SheetHeader className="border-b">
              <SheetTitle>{def.title}</SheetTitle>
              <SheetDescription>{def.description}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-4 pb-6">{WIDGETS[widget.type].render(data)}</div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

