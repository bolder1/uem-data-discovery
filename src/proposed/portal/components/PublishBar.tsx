import { PageFooter } from '@/components/layout/PageFooter'
import { useEffect, useState } from 'react'

/** Anything (e.g. the dashboard) can open the publish dialog with this. */
export const openPublish = () => window.dispatchEvent(new Event('ssp:open-publish'))
import { Send } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { useAuth } from '@/proposed/portal/lib/auth'
import { diffConfig } from '@/proposed/portal/lib/diff'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/proposed/portal/components/common'

/** Sticky bar shown while the draft differs from the last published version. */
export function PublishBar() {
  const { hasUnpublished, discardDraft, publish, devices, latest, draft } = useStore()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  useEffect(() => {
    const on = () => setOpen(true)
    window.addEventListener('ssp:open-publish', on)
    return () => window.removeEventListener('ssp:open-publish', on)
  }, [])
  if (!hasUnpublished) return null

  const changes = diffConfig(latest.config, draft)
  const counts = devices.reduce<Record<string, number>>((a, d) => ({ ...a, [d.platform]: (a[d.platform] ?? 0) + 1 }), {})

  return (
    <>
      <PageFooter>
        <span className="size-2 rounded-full bg-amber-500" />
        <p className="flex-1 text-sm text-slate-700">
          <span className="font-medium text-slate-900">Unpublished changes.</span><span className="max-sm:hidden"> Devices keep version {latest.version} until you publish.</span>
        </p>
        <Button variant="ghost" size="sm" onClick={discardDraft}>Discard</Button>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Send /> Publish<span className="max-sm:hidden"> to {devices.length} devices</span>
        </Button>
      </PageFooter>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Publish version {latest.version + 1}</DialogTitle>
            <DialogDescription>
              The new settings go to every managed device. Each device applies them at its next sync, with no reinstall.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              {(['macOS', 'iPadOS', 'iOS'] as const).map((p) => (
                <div key={p} className="rounded-lg bg-slate-50 py-2">
                  <p className="text-lg font-semibold tabular-nums text-slate-900">{counts[p] ?? 0}</p>
                  <p className="text-xs text-slate-500">{p}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-800">Review changes <span className="font-normal text-slate-500">({changes.length})</span></p>
              <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg ring-1 ring-slate-200">
                {changes.map((c, i) => (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-3 px-3 py-2 text-xs">
                    <span><span className="block text-slate-400">{c.area}</span><span className="text-slate-800">{c.what}</span></span>
                    <span className="self-center text-slate-500"><span className="line-through decoration-slate-300">{c.before}</span> → <span className="font-medium text-slate-900">{c.after}</span></span>
                  </li>
                ))}
              </ul>
            </div>
            <Field label="What changed?" hint="Shown in the version history and audit log.">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={changes[0] ? `e.g. ${changes[0].area}: ${changes[0].what}` : 'e.g. Added Figma to the catalog'} autoFocus />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                publish(note.trim(), user?.name ?? 'Admin')
                setNote('')
                setOpen(false)
              }}
            >
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
