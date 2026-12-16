// UEM revamp → Devices → Enroll devices. Open it and the QR code is already on
// screen: pick a platform on the left, follow four steps on the right. The
// configuration picker decides which group a device lands in (and so which
// policies it gets on day one). Platforms whose setup isn't finished on the
// Getting Started checklist say so instead of showing a code that won't work.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, Mail, MonitorSmartphone } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AuditStamp, PageHeader, StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import { useEmptyTenant } from '@/lib/designVariant'
import { PLATFORMS, stepsFor, type Platform, type StepId } from '@/lib/gettingStarted'
import { useGettingStarted } from '@/lib/useGettingStarted'
import { inventory } from '@/data/deviceInventory'
import { useDeviceGroups } from '@/data/deviceGroups'

/* ── per-platform content ────────────────────────────────── */

interface Method {
  /** One line on how this platform enrolls. */
  method: string
  steps: string[]
  /** A second route worth knowing, e.g. Apple Business Manager. */
  note?: string
  qrCaption: string
}

const METHODS: Record<Platform, Method> = {
  windows: {
    method: 'Work account sign-in, or the miniOrange agent',
    steps: [
      'On the PC, open Settings › Accounts › Access work or school.',
      'Select Connect and sign in with the user’s work account.',
      'For PCs that can’t sign in, download and run the agent from the link instead.',
      'The PC shows up in Devices within a few minutes.',
    ],
    note: 'New PCs can set themselves up with Autopilot once Microsoft Entra ID is connected.',
    qrCaption: 'Opens the agent download',
  },
  macos: {
    method: 'Enrollment link, or Apple Business Manager',
    steps: [
      'On the Mac, open the link in Safari and sign in with the user’s work account.',
      'Download the enrollment profile when asked.',
      'Open System Settings › General › Device Management and install the profile.',
      'The Mac shows up in Devices after its first check-in.',
    ],
    note: 'Macs bought through Apple Business Manager enroll themselves during setup, with no link needed.',
    qrCaption: 'Scan with an iPhone to send the link to the Mac',
  },
  ios: {
    method: 'QR code or user enrollment link',
    steps: [
      'Scan the code with the Camera app, or open the link in Safari.',
      'Sign in with the user’s work account and allow the profile download.',
      'Open Settings › Profile Downloaded and tap Install.',
      'The device shows up in Devices after its first check-in.',
    ],
    note: 'Personal devices get a user enrollment: work data stays separate and personal data stays private. Company devices from Apple Business Manager enroll during setup.',
    qrCaption: 'Scan with the Camera app',
  },
  android: {
    method: 'QR code for fully managed devices, link for a work profile',
    steps: [
      'On a new or reset device, tap the welcome screen six times to open the QR reader.',
      'Scan the code. The device installs the management app and sets itself up.',
      'For a personal phone, open the link instead. It adds a work profile and leaves personal apps alone.',
      'The device shows up in Devices once setup finishes.',
    ],
    note: 'Devices bought from a zero-touch reseller enroll on first boot.',
    qrCaption: 'Scan from the setup screen',
  },
  linux: {
    method: 'Agent install command',
    steps: [
      'Open a terminal on the machine.',
      'Run the command below as root. It installs the agent and enrolls the machine.',
      'Check the agent is running: systemctl status miniorange-agent.',
      'The machine shows up in Devices within a few minutes.',
    ],
    qrCaption: '',
  },
}

/** The Getting Started step each platform can't enroll without. */
const PREREQ: Record<Platform, StepId | null> = {
  windows: 'winEnroll',
  macos: 'apns',
  ios: 'apns',
  android: 'androidEnterprise',
  linux: null,
}
const allSteps = stepsFor(PLATFORMS.map((p) => p.id))
const stepTitle = (id: StepId) => allSteps.find((s) => s.id === id)?.title ?? id

/* ── fake QR ─────────────────────────────────────────────── */

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

const QR_N = 29

/** A QR-looking grid seeded from the link. It doesn't scan; it changes when the link does. */
function FakeQr({ value, className }: { value: string; className?: string }) {
  let s = hash(value) || 1
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 }
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= QR_N - 8 && y < 8) || (x < 8 && y >= QR_N - 8)
  let d = ''
  for (let y = 0; y < QR_N; y++) {
    for (let x = 0; x < QR_N; x++) {
      if (inFinder(x, y)) continue
      const timing = (x === 6 || y === 6) ? (x + y) % 2 === 0 : rnd() < 0.5
      if (timing) d += `M${x} ${y}h1v1h-1z`
    }
  }
  const finder = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
  d += finder(0, 0) + finder(QR_N - 7, 0) + finder(0, QR_N - 7)
  return (
    <svg viewBox={`-2 -2 ${QR_N + 4} ${QR_N + 4}`} className={className} role="img" aria-label="Enrollment QR code" shapeRendering="crispEdges">
      <rect x={-2} y={-2} width={QR_N + 4} height={QR_N + 4} fill="white" />
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

/* ── bits ────────────────────────────────────────────────── */

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button variant="outline" size="sm" aria-label={label}
      onClick={() => { void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}

const NO_GROUP = 'none'
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function Enrollment() {
  const newTenant = useEmptyTenant()
  const { state } = useGettingStarted()
  const groups = useDeviceGroups()
  const [params, setParams] = useSearchParams()
  const fromUrl = PLATFORMS.find((p) => p.id === params.get('platform'))?.id
  const platform: Platform = fromUrl ?? state.platforms[0] ?? 'windows'
  const pickPlatform = (p: Platform) => setParams((x) => { x.set('platform', p); return x }, { replace: true })

  const [config, setConfig] = useState(NO_GROUP)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invitee, setInvitee] = useState('')
  const [sent, setSent] = useState<{ to: string; at: string }>()

  // A platform that already has enrolled devices was set up long ago (sample tenant).
  const enrolledHere = (p: Platform) => !newTenant && (p === 'macos' ? inventory.some((d) => d.platform === 'macOS') : p === 'ios' && inventory.some((d) => d.platform !== 'macOS'))
  const ready = (p: Platform) => { const req = PREREQ[p]; return !req || state.done.includes(req) || enrolledHere(p) }
  const m = METHODS[platform]
  const label = PLATFORMS.find((p) => p.id === platform)!.label
  const req = PREREQ[platform]
  const blocked = !ready(platform)

  const group = groups.find((g) => g.id === config)
  const link = `https://enroll.miniorange.com/acme/${platform}${group ? `?group=${slug(group.name)}` : ''}`
  const linuxCmd = `curl -fsSL https://enroll.miniorange.com/acme/linux/install.sh | sudo bash -s -- --token ${hash(link).toString(36)}${group ? ` --group ${slug(group.name)}` : ''}`

  const recent = newTenant ? [] : [...inventory].sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt)).slice(0, 5)

  const sendInvite = () => {
    setSent({ to: invitee.trim(), at: new Date().toISOString() })
    setInvitee('')
    setInviteOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Devices', to: '/devices' }, { label: 'Enroll devices' }]}
        title="Enroll devices"
        description="Bring a device under management. Pick its platform, then scan the code or share the link."
        actions={<Button variant="outline" onClick={() => setInviteOpen(true)}><Mail className="size-4" />Invite by email or SMS</Button>}
      />

      {sent && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>Enrollment invite sent to <span className="font-medium">{sent.to}</span>.</span>
          <AuditStamp at={sent.at} by="gautam" />
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
        <Card className="gap-0 py-2">
          <p className="px-4 pb-2 pt-1 text-xs font-medium text-muted-foreground">Platform</p>
          <ul role="tablist" aria-label="Platform" aria-orientation="vertical" className="space-y-0.5 px-2">
            {PLATFORMS.map((p) => {
              const selected = p.id === platform
              const ok = ready(p.id)
              return (
                <li key={p.id}>
                  <button type="button" role="tab" aria-selected={selected} onClick={() => pickPlatform(p.id)}
                    className={cn('flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      selected ? 'bg-brand/10 font-medium text-brand' : 'text-foreground hover:bg-muted/60')}>
                    <span>{p.label}</span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                      <StatusDot className={ok ? 'bg-emerald-500' : 'bg-amber-500'} />{ok ? 'Ready' : 'Setup needed'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card className="gap-0 py-0">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b px-6 py-4">
              <div>
                <h2 className="text-base font-semibold">{label}</h2>
                <p className="text-sm text-muted-foreground">{m.method}</p>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="enroll-config" className="text-sm font-normal text-muted-foreground">Lands in</Label>
                <Select value={config} onValueChange={setConfig}>
                  <SelectTrigger id="enroll-config" className="h-9 w-56"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_GROUP}>Default (all-device policies)</SelectItem>
                    {groups.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-8 p-6 md:grid-cols-[1fr_15rem]">
              <ol className="space-y-4">
                {m.steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
                    <p className="pt-0.5 text-sm text-foreground">{s}</p>
                  </li>
                ))}
                {m.note && <li className="pl-9 text-xs text-muted-foreground">{m.note}</li>}
              </ol>

              {blocked && req ? (
                <div className="self-start rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <p className="flex items-center gap-2 font-medium"><StatusDot className="bg-amber-500" />Finish “{stepTitle(req)}” first</p>
                  <p className="mt-1 text-amber-800">{label} devices can’t enroll until this is done. The code and link appear here after.</p>
                  <Button asChild variant="outline" size="sm" className="mt-3 bg-white">
                    <Link to="/getting-started">Go to Getting started</Link>
                  </Button>
                </div>
              ) : platform !== 'linux' ? (
                <div className="flex flex-col items-center gap-2 self-start">
                  <div className="rounded-xl border bg-white p-3">
                    <FakeQr value={link} className="size-48 text-slate-900" />
                  </div>
                  <p className="text-center text-xs text-muted-foreground">{m.qrCaption}</p>
                </div>
              ) : null}
            </div>

            {!blocked && (
              <div className="space-y-2 border-t px-6 py-4">
                <p className="text-sm font-medium">{platform === 'linux' ? 'Install command' : platform === 'windows' ? 'Agent download link' : 'Enrollment link'}</p>
                {platform === 'linux' ? (
                  <div className="flex items-start gap-2">
                    <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-slate-900 px-3 py-2.5 font-mono text-xs text-slate-100"><code>{linuxCmd}</code></pre>
                    <CopyButton value={linuxCmd} label="Copy install command" />
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input readOnly value={link} aria-label="Enrollment link" className="h-9 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
                    <CopyButton value={link} label="Copy enrollment link" />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {group ? `Devices join ${group.name} and get its policies on first check-in.` : 'Devices get your all-device policies on first check-in.'} The link works for 30 days.
                </p>
              </div>
            )}
          </Card>

          <Card className="gap-0 py-0">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
              <h2 className="text-sm font-semibold">Recently enrolled</h2>
              {recent.length > 0 && <Link to="/devices" className="text-sm text-muted-foreground hover:text-foreground">All devices</Link>}
            </div>
            {recent.length ? (
              <ul className="divide-y">
                {recent.map((d) => (
                  <li key={d.id}>
                    <Link to={`/devices/${d.id}`} className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:bg-muted/40">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground"><MonitorSmartphone className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{d.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{d.platform} · {d.owner?.name ?? 'No assigned user'}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDate(d.enrolledAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-muted-foreground">No devices yet. They appear here as they enroll.</p>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite by email or SMS</DialogTitle>
            <DialogDescription>
              Sends the {label} enrollment link{group ? ` for ${group.name}` : ''}. The person opens it on the device they want to enroll.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (invitee.trim()) sendInvite() }} className="space-y-2">
            <Label htmlFor="invitee">Email or phone number</Label>
            <Input id="invitee" autoFocus value={invitee} onChange={(e) => setInvitee(e.target.value)} placeholder="name@acme.com or +91 98765 43210" />
            {blocked && req && <p className="text-xs text-amber-800">Finish “{stepTitle(req)}” first. The link won’t work until then.</p>}
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!invitee.trim() || blocked}>Send invite</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
