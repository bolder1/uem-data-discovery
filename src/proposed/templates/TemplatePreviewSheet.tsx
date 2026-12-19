import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { categoryById, type CategoryId } from '@/data/windowsPolicySchema'
import { payloads } from '@/data/profiles'
import { formatValue } from '@/lib/windowsPolicy'
import type { PolicyTemplate } from '@/data/policyTemplates'

/** Every setting a template sets, read-only, grouped by category. */
export function TemplatePreviewSheet({
  template,
  onOpenChange,
  onUse,
}: {
  template: PolicyTemplate | null
  onOpenChange: (open: boolean) => void
  onUse: (t: PolicyTemplate) => void
}) {
  return (
    <Sheet open={!!template} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        {template && (
          <>
            <SheetHeader className="border-b">
              <SheetTitle>{template.name}</SheetTitle>
              <SheetDescription>{template.summary}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto p-4">
              {template.platform === 'windows' ? <WindowsSettings t={template} /> : <AppleSettings t={template} />}
            </div>
            <SheetFooter className="flex-row justify-end border-t">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
              <Button onClick={() => onUse(template)}>Use template</Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function WindowsSettings({ t }: { t: PolicyTemplate }) {
  const cats = Object.entries(t.windows ?? {})
  if (cats.length === 0) return <p className="text-sm text-muted-foreground">This template sets nothing yet.</p>
  return cats.map(([id, values]) => {
    const cat = categoryById(id as CategoryId)
    const defs = cat.sections.flatMap((s) => s.settings)
    return (
      <section key={id} className="space-y-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{cat.label}</h3>
        <dl className="divide-y rounded-lg border">
          {Object.entries(values ?? {}).map(([k, v]) => {
            const def = defs.find((d) => d.id === k)
            return (
              <div key={k} className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm">
                <dt className="text-muted-foreground">{def?.label ?? k}</dt>
                <dd className="font-medium">{def ? formatValue(def, v) : String(v)}</dd>
              </div>
            )
          })}
        </dl>
      </section>
    )
  })
}

function AppleSettings({ t }: { t: PolicyTemplate }) {
  const keys = t.apple ?? []
  if (keys.length === 0) return <p className="text-sm text-muted-foreground">Starts empty. You add settings in the profile editor.</p>
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Settings added</h3>
      <ul className="divide-y rounded-lg border">
        {keys.map((k) => (
          <li key={k} className="px-3 py-2 text-sm">{payloads.find((p) => p.key === k)?.label ?? k}</li>
        ))}
      </ul>
    </section>
  )
}
