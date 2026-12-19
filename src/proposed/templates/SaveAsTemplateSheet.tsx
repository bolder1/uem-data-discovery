import { useState } from 'react'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/** Name and describe a new template made from the settings of a policy or profile. */
export function SaveAsTemplateSheet({
  open,
  onOpenChange,
  defaultName,
  what,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultName: string
  /** "policy" or "profile", for the copy. */
  what: string
  onSave: (name: string, summary: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        {/* Keyed by open so each opening starts from the policy's name. */}
        {open && <Form key={defaultName} defaultName={defaultName} what={what} onSave={onSave} onCancel={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function Form({ defaultName, what, onSave, onCancel }: { defaultName: string; what: string; onSave: (name: string, summary: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(defaultName ? `${defaultName} template` : '')
  const [summary, setSummary] = useState('')
  const ok = name.trim().length > 0
  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSave(name.trim(), summary.trim())
      }}
    >
      <SheetHeader className="border-b">
        <SheetTitle>Save as template</SheetTitle>
        <SheetDescription>Copies this {what}'s settings. Assignments are not included.</SheetDescription>
      </SheetHeader>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div className="space-y-1.5">
          <Label htmlFor="tpl-name">Name</Label>
          <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tpl-summary">Description</Label>
          <Textarea id="tpl-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="What it is for" />
        </div>
      </div>
      <SheetFooter className="flex-row justify-end border-t">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!ok}>Save template</Button>
      </SheetFooter>
    </form>
  )
}
