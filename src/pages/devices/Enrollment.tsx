// UEM revamp → Devices → Enroll devices. Pick a platform from the logo row,
// then three steps, each with one action. Who enrolled (or is asking to) sits
// underneath. Extras (invite by email or SMS, the group new devices land in)
// live in the ⋯ menu so the page shows only what the next device needs.
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, Download, Ellipsis, Mail, MonitorSmartphone, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AuditStamp, Callout, OsLogo, PageHeader, StatusDot } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import { useEmptyTenant } from '@/lib/designVariant'
import { PLATFORMS, stepsFor, type Platform, type StepId } from '@/lib/gettingStarted'
import { useGettingStarted } from '@/lib/useGettingStarted'
import { inventory } from '@/data/deviceInventory'
import { useDeviceGroups } from '@/data/deviceGroups'
import { RequestRow, SimulateButton } from '@/components/onboarding/parts'
import { onboardingActions, useOnboarding } from '@/lib/useOnboarding'
import { TOKEN_KEY, hasFirstDevice, pendingRequests } from '@/lib/onboarding'

/* ── per-platform steps: a short title, at most one short line, one action ── */

type Action = 'download' | 'key' | 'approve' | 'qr' | 'command' | null
interface Step { title: string; detail?: string; action: Action }

const STEPS: Record<Platform, Step[]> = {
  windows: [
    { title: 'Get the agent', detail: 'Run it on the PC.', action: 'download' },
    { title: 'Enter this key', detail: 'The agent asks for it.', action: 'key' },
    { title: 'Approve the PC', action: 'approve' },
  ],
  macos: [
    { title: 'Open the link on the Mac', action: 'qr' },
    { title: 'Install the profile', detail: 'System Settings › Device Management.', action: null },
    { title: 'It checks in', detail: 'Shows in Devices in a few minutes.', action: null },
  ],
  ios: [
    { title: 'Scan with the Camera', action: 'qr' },
    { title: 'Install the profile', detail: 'Settings › Profile Downloaded.', action: null },
    { title: 'It checks in', detail: 'Shows in Devices in a few minutes.', action: null },
  ],
  android: [
    { title: 'Scan from setup', detail: 'Tap the welcome screen 6 times.', action: 'qr' },
    { title: 'It sets itself up', detail: 'Or open the link for a work profile.', action: null },
    { title: 'It checks in', detail: 'Shows in Devices when setup ends.', action: null },
  ],
  linux: [
    { title: 'Copy the command', action: 'command' },
    { title: 'Run it as root', detail: 'Installs and enrolls the agent.', action: null },
    { title: 'It checks in', detail: 'Shows in Devices in a few minutes.', action: null },
  ],
}

/** The Getting Started step each platform can't enroll without. */
const PREREQ: Record<Platform, StepId | null> = {
  // The agent needs nothing set up first; the token key and approval stand in for it.
  windows: null,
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

function CopyButton({ value, label, children, onCopy }: { value: string; label: string; children?: ReactNode; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button variant="outline" size="sm" aria-label={label}
      onClick={() => { void navigator.clipboard?.writeText(value); onCopy?.(); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? 'Copied' : children ?? 'Copy'}
    </Button>
  )
}

/** One step: a number (a check once done), a title, a short line, and its one action. */
function StepCard({ n, step, done, children }: { n: number; step: Step; done?: boolean; children?: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-3 p-5">
      <div className="flex items-center gap-2.5">
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
          done ? 'bg-brand text-brand-foreground' : 'bg-secondary text-muted-foreground',
          // IDP: the Create policy Stepper's discs.
          'idp:size-6', done ? 'idp:bg-primary idp:text-primary-foreground' : 'idp:bg-gray-500 idp:text-white', 'idp:text-[13px] idp:font-medium')}>
          {done ? <Check className="size-3.5 idp:size-3" strokeWidth={3} aria-label="Done" /> : n}
        </span>
        <p className="text-sm font-medium text-foreground">{step.title}</p>
      </div>
      {step.detail && <p className="-mt-1 pl-[34px] text-sm text-muted-foreground idp:text-text-tertiary">{step.detail}</p>}
      {children && <div className="pl-[34px]">{children}</div>}
    </li>
  )
}

const NO_GROUP = 'none'
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function Enrollment() {
  const idp = useIsIdp()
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
  const onboarding = useOnboarding()
  const [welcomeOpen, setWelcomeOpen] = useState(params.get('from') === 'welcome')
  const chosen = onboarding.answers.platforms.length ? onboarding.answers.platforms : state.platforms
  // The admin's own platforms first, so their setup leads.
  const ordered = [...PLATFORMS.filter((p) => chosen.includes(p.id)), ...PLATFORMS.filter((p) => !chosen.includes(p.id))]
  const requests = [...onboarding.requests].sort((x, y) => Number(y.status === 'pending') - Number(x.status === 'pending') || y.at.localeCompare(x.at))
  const waiting = pendingRequests(onboarding).length

  // A platform that already has enrolled devices was set up long ago (sample tenant).
  const enrolledHere = (p: Platform) => !newTenant && (p === 'macos' ? inventory.some((d) => d.platform === 'macOS') : p === 'ios' && inventory.some((d) => d.platform !== 'macOS'))
  const ready = (p: Platform) => { const req = PREREQ[p]; return !req || state.done.includes(req) || enrolledHere(p) }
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

  const action = (a: Action) => {
    switch (a) {
      case 'download':
        return (
          <Button size="sm" variant={onboarding.agentDownloaded ? 'outline' : 'default'} onClick={onboardingActions.download}>
            <Download className="size-4" />{onboarding.agentDownloaded ? 'Download again' : 'Download .msi'}
          </Button>
        )
      case 'key':
        return (
          <div className="flex items-center gap-2">
            <code className="truncate font-mono text-sm tracking-wide text-foreground">{TOKEN_KEY}</code>
            <CopyButton value={TOKEN_KEY} label="Copy token key" onCopy={onboardingActions.copyToken} />
          </div>
        )
      case 'approve':
        return waiting
          ? <span className="inline-flex items-center gap-1.5 text-sm text-foreground"><StatusDot className="bg-warning-500" />{waiting} waiting below</span>
          : hasFirstDevice(onboarding)
            ? <Link to="/devices" className="text-sm font-medium text-brand hover:underline">View in Devices</Link>
            : <span className="text-sm text-muted-foreground">Requests appear below.</span>
      case 'qr':
        return (
          <div className="flex items-end gap-3">
            <div className="rounded-lg border bg-white p-1.5"><FakeQr value={link} className="size-24 text-gray-900" /></div>
            <CopyButton value={link} label="Copy enrollment link">Copy link</CopyButton>
          </div>
        )
      case 'command':
        return <CopyButton value={linuxCmd} label="Copy install command">Copy command</CopyButton>
      default:
        return null
    }
  }
  const stepDone = (a: Action) =>
    (a === 'download' && onboarding.agentDownloaded) || (a === 'key' && (onboarding.tokenCopied || onboarding.requests.length > 0)) || (a === 'approve' && hasFirstDevice(onboarding))

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Devices', to: '/devices' }, { label: 'Enroll devices' }]}
        title="Enroll devices"
        description="Pick a platform, then follow three steps."
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More enrollment options"><Ellipsis className="size-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem onSelect={() => setInviteOpen(true)}><Mail />Invite by email or SMS</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">New devices land in</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={config} onValueChange={setConfig}>
                <DropdownMenuRadioItem value={NO_GROUP}>Default (all-device policies)</DropdownMenuRadioItem>
                {groups.map((g) => <DropdownMenuRadioItem key={g.id} value={g.id}>{g.name}</DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      {welcomeOpen && idp && (
        <div role="status">
          <Callout tone="info">
            <div className="flex items-center gap-3">
              <p className="flex-1">You’re set. Enroll one {label} device to see your console fill in.</p>
              <Button variant="ghost" size="icon" className="size-7" aria-label="Dismiss" onClick={() => setWelcomeOpen(false)}><X className="size-4" /></Button>
            </div>
          </Callout>
        </div>
      )}
      {welcomeOpen && !idp && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/5 px-4 py-2.5 text-sm">
          <p className="flex-1">You’re set. Enroll one {label} device to see your console fill in.</p>
          <Button variant="ghost" size="icon" className="size-7" aria-label="Dismiss" onClick={() => setWelcomeOpen(false)}><X className="size-4" /></Button>
        </div>
      )}

      {sent && idp && (
        <div role="status">
          <Callout tone="neutral">
            <span className="flex flex-wrap items-center gap-3">
              <span>Invite sent to <span className="font-medium">{sent.to}</span>.</span>
              <AuditStamp at={sent.at} by="gautam" />
            </span>
          </Callout>
        </div>
      )}
      {sent && !idp && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>Invite sent to <span className="font-medium">{sent.to}</span>.</span>
          <AuditStamp at={sent.at} by="gautam" />
        </div>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        <div role="tablist" aria-label="Platform" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b px-3 pt-2 idp:border-border-subtle">
          {ordered.map((p) => {
            const selected = p.id === platform
            return (
              <button key={p.id} type="button" role="tab" aria-selected={selected} onClick={() => pickPlatform(p.id)}
                className={cn('relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-2.5 pt-1.5 text-sm transition-colors',
                  selected ? 'border-brand font-medium text-foreground idp:text-primary' : 'border-transparent text-muted-foreground hover:text-foreground idp:text-text-tertiary idp:hover:text-foreground')}>
                <OsLogo platform={p.id} muted={!selected} className="size-[18px]" />
                {p.label}
                {!ready(p.id) && <span className="size-1.5 rounded-full bg-warning-500" aria-label="Setup needed" />}
              </button>
            )
          })}
          {group && <span className="ml-auto self-center pb-2 text-xs text-muted-foreground">Lands in {group.name}</span>}
        </div>

        {blocked && req && idp ? (
          <div className="p-5">
            <Callout tone="notice" title={`Finish “${stepTitle(req)}” first`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{label} can’t enroll until then.</span>
                <Button asChild size="sm"><Link to="/getting-started">Set it up</Link></Button>
              </div>
            </Callout>
          </div>
        ) : blocked && req ? (
          <div className="flex flex-wrap items-center gap-4 px-5 py-6">
            <StatusDot className="bg-warning-500" />
            <p className="flex-1 text-sm"><span className="font-medium">Finish “{stepTitle(req)}” first.</span> <span className="text-muted-foreground">{label} can’t enroll until then.</span></p>
            <Button asChild size="sm"><Link to="/getting-started">Set it up</Link></Button>
          </div>
        ) : (
          <ol className="grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
            {STEPS[platform].map((st, i) => (
              <StepCard key={st.title} n={i + 1} step={st} done={stepDone(st.action)}>{action(st.action)}</StepCard>
            ))}
          </ol>
        )}
      </Card>

      {newTenant ? (
        <Card className="gap-0 py-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 idp:border-border-subtle">
            <h2 className="text-sm font-semibold idp:text-base">Requests{waiting > 0 && <span className="ml-2 font-normal text-muted-foreground">{waiting} waiting</span>}</h2>
            <SimulateButton onClick={onboardingActions.simulateRequest}>a PC enters the key</SimulateButton>
          </div>
          {requests.length ? (
            <div className="divide-y idp:divide-border-subtle">{requests.map((r) => <RequestRow key={r.id} r={r} />)}</div>
          ) : (
            <p className="px-5 py-4 text-sm text-muted-foreground">A PC shows up here after it enters the key.</p>
          )}
        </Card>
      ) : (
        <Card className="gap-0 py-0">
          <div className="flex items-center justify-between gap-3 border-b px-5 py-3 idp:border-border-subtle">
            <h2 className="text-sm font-semibold idp:text-base">Recently enrolled</h2>
            {recent.length > 0 && <Link to="/devices" className="text-sm text-muted-foreground hover:text-foreground">All devices</Link>}
          </div>
          <ul className="divide-y idp:divide-border-subtle">
            {recent.map((d) => (
              <li key={d.id}>
                <Link to={`/devices/${d.id}`} className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:bg-muted/40 idp:min-h-13 idp:py-1.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground"><MonitorSmartphone className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{d.name}</span>
                    <span className="block truncate text-xs text-muted-foreground idp:text-[13px] idp:text-text-tertiary">{d.platform} · {d.owner?.name ?? 'No assigned user'}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDate(d.enrolledAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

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
            {blocked && req && (idp
              ? <Callout tone="notice">Finish “{stepTitle(req)}” first. The link won’t work until then.</Callout>
              : <p className="text-xs text-warning-800">Finish “{stepTitle(req)}” first. The link won’t work until then.</p>)}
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
