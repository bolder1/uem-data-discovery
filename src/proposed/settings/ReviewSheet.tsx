import { ArrowRight } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { SECTIONS } from './sections'
import type { Change } from './settingsStore'

/** Every change, before → after, grouped by section, then Save. */
export function ReviewSheet({
  open,
  onOpenChange,
  changes,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  changes: Change[]
  onSave: () => void
}) {
  const groups = SECTIONS.map((s) => ({ s, items: changes.filter((c) => c.section === s.id) })).filter((g) => g.items.length > 0)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Review changes</SheetTitle>
          <SheetDescription>These apply to the whole organisation as soon as you save.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {groups.map(({ s, items }) => (
            <section key={s.id} className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{s.label}</h3>
              <ul className="divide-y rounded-lg border">
                {items.map((c) => (
                  <li key={c.key} className="space-y-1 px-3 py-2.5 text-sm">
                    <p className="font-medium">{c.label}</p>
                    <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
                      <span className="line-through decoration-muted-foreground/50">{c.before}</span>
                      <ArrowRight className="size-3.5 shrink-0" aria-label="changes to" />
                      <span className="text-foreground">{c.after}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <SheetFooter className="flex-row justify-end border-t">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Keep editing</Button>
          <Button onClick={onSave}>Save {changes.length} {changes.length === 1 ? 'change' : 'changes'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
