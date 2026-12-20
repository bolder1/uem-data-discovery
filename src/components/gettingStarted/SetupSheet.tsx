// One short setup form per platform prerequisite. Mocked: the primary button
// marks the step done. Never multi-step (DESIGN.md: no drawers for multi-step work).
import { useState, type ReactNode } from 'react'
import { Copy, Download } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useConfirmClose } from '@/components/apps/forms'
import type { StepDef, StepId } from '@/lib/gettingStarted'

const LINUX_CMD = 'curl -fsSL https://uem.example.com/agent/install.sh | sudo bash'

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

type Draft = { file: string; text: string; on: boolean }
const EMPTY: Draft = { file: '', text: '', on: false }

/** What each step asks for, and whether the draft is enough to finish it. */
const FORMS: Record<string, { action: string; ready: (d: Draft) => boolean }> = {
  apns: { action: 'Upload certificate', ready: (d) => !!d.file && d.text.includes('@') },
  abm: { action: 'Connect', ready: (d) => !!d.file },
  winEnroll: { action: 'Save', ready: (d) => d.on },
  entra: { action: 'Connect', ready: (d) => d.text.trim().length > 0 },
  androidEnterprise: { action: 'Bind', ready: (d) => d.text.includes('@') },
  linuxAgent: { action: 'Mark as done', ready: () => true },
}

export function SetupSheet({ step, onClose, onDone }: { step: StepDef | null; onClose: () => void; onDone: (id: StepId) => void }) {
  if (!step) return null
  return <SetupSheetOpen key={step.id} step={step} onClose={onClose} onDone={onDone} />
}

function SetupSheetOpen({ step, onClose, onDone }: { step: StepDef; onClose: () => void; onDone: (id: StepId) => void }) {
  const [d, setD] = useState<Draft>(EMPTY)
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const form = FORMS[step.id]
  const { requestClose, dialog } = useConfirmClose(JSON.stringify(d) !== JSON.stringify(EMPTY), onClose)
  const finish = () => { onDone(step.id); onClose() }

  return (
    <Sheet open onOpenChange={(o) => !o && requestClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md idp:sm:max-w-(--sheet-w)">
        <SheetHeader className="border-b px-6 py-4 text-left">
          <SheetTitle className="text-lg">{step.title}</SheetTitle>
          <SheetDescription>{step.why}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {step.id === 'apns' && (
            <>
              <Field id="gs-apns-file" label="Certificate file" hint="The .pem file from the Apple Push Certificates Portal.">
                <Input id="gs-apns-file" type="file" accept=".pem" onChange={(e) => set({ file: e.target.files?.[0]?.name ?? '' })} />
              </Field>
              <Field id="gs-apns-id" label="Apple ID used to create it" hint="You will need the same Apple ID to renew it each year.">
                <Input id="gs-apns-id" type="email" value={d.text} onChange={(e) => set({ text: e.target.value })} />
              </Field>
            </>
          )}
          {step.id === 'abm' && (
            <Field id="gs-abm-file" label="Server token" hint="Download it from Apple Business Manager > Preferences > Your MDM servers.">
              <Input id="gs-abm-file" type="file" accept=".p7m" onChange={(e) => set({ file: e.target.files?.[0]?.name ?? '' })} />
            </Field>
          )}
          {step.id === 'winEnroll' && (
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Label htmlFor="gs-win">Allow Windows devices to enroll</Label>
                <p className="text-xs text-muted-foreground">Users sign in with their work account in Settings &gt; Accounts &gt; Access work or school.</p>
              </div>
              <Switch id="gs-win" checked={d.on} onCheckedChange={(on) => set({ on })} />
            </div>
          )}
          {step.id === 'entra' && (
            <Field id="gs-entra" label="Tenant ID" hint="Microsoft Entra admin center > Overview > Tenant ID.">
              <Input id="gs-entra" value={d.text} onChange={(e) => set({ text: e.target.value })} placeholder="00000000-0000-0000-0000-000000000000" />
            </Field>
          )}
          {step.id === 'androidEnterprise' && (
            <Field id="gs-ae" label="Google account to bind with" hint="Use an account your organization controls; it owns the enterprise.">
              <Input id="gs-ae" type="email" value={d.text} onChange={(e) => set({ text: e.target.value })} />
            </Field>
          )}
          {step.id === 'linuxAgent' && (
            <div className="space-y-4">
              <Button variant="outline"><Download className="size-4" />Download agent (.deb)</Button>
              <Field id="gs-linux" label="Or install from a terminal">
                <div className="flex items-center gap-2">
                  <Input id="gs-linux" readOnly value={LINUX_CMD} className="font-mono text-xs" />
                  <Button variant="outline" size="icon" aria-label="Copy command" onClick={() => navigator.clipboard?.writeText(LINUX_CMD)}>
                    <Copy className="size-4" />
                  </Button>
                </div>
              </Field>
            </div>
          )}
        </div>

        <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-3">
          <Button variant="outline" onClick={requestClose}>Cancel</Button>
          <Button disabled={!form.ready(d)} onClick={finish}>{form.action}</Button>
        </SheetFooter>
      </SheetContent>
      {dialog}
    </Sheet>
  )
}
