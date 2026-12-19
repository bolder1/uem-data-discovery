import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, MoreHorizontal, Star, Trash2, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import type { Audience, CatalogApp, ManagedDevice } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AUDIENCE_META, fromChoice, toChoice, type AudienceChoice } from '@/proposed/portal/components/common'
import { AppLogo } from '@/proposed/portal/components/AppLogo'

const CHOICE_COPY: Record<AudienceChoice, { title: string; sub: string }> = {
  all: { title: 'Everyone', sub: 'Teachers and students can see and install it.' },
  teacher: { title: 'Teachers only', sub: 'Hidden from students’ portals.' },
  student: { title: 'Students only', sub: 'Hidden from teachers’ portals.' },
}

const sees = (c: AudienceChoice, a: Audience) => c === 'all' || c === a

/** Devices that can run this app, split by who would gain or lose it if the audience changed. */
function impact(app: CatalogApp, devices: ManagedDevice[], next: AudienceChoice) {
  const cur = toChoice(app.audience)
  const eligible = devices.filter((d) => app.platforms.includes(d.platform))
  return {
    losing: eligible.filter((d) => sees(cur, d.audience) && !sees(next, d.audience)),
    gaining: eligible.filter((d) => !sees(cur, d.audience) && sees(next, d.audience)),
  }
}

const people = (ds: ManagedDevice[]) => {
  const t = ds.filter((d) => d.audience === 'teacher').length
  const s = ds.length - t
  return [t && `${t} teacher${t === 1 ? '' : 's'}`, s && `${s} student${s === 1 ? '' : 's'}`].filter(Boolean).join(' and ')
}

/** Read-only pill that opens the change dialog. The only way to change who sees an app. */
export function AudienceButton({ app, onClick, size = 'md' }: { app: CatalogApp; onClick: () => void; size?: 'sm' | 'md' }) {
  const c = toChoice(app.audience)
  const M = AUDIENCE_META[c]
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Who sees ${app.name}: ${CHOICE_COPY[c].title}. Change`}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        c === 'all' && 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
        c === 'teacher' && 'border-teal-200 bg-teal-50 text-teal-800 hover:border-teal-300',
        c === 'student' && 'border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-300',
      )}
    >
      <M.icon className="size-3.5" /> {CHOICE_COPY[c].title}
      <ChevronDown className="size-3 opacity-50 transition-transform group-hover:translate-y-px" />
    </button>
  )
}

/** Pick a new audience, see exactly who gains or loses the app, then confirm. Losing access needs an explicit tick. */
export function AudienceDialog({ app, onClose, onConfirm }: { app: CatalogApp | null; onClose: () => void; onConfirm: (id: string, a: Audience[] | undefined) => void }) {
  return (
    <Dialog open={!!app} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">{app && <AudienceDialogBody key={app.id} app={app} onClose={onClose} onConfirm={onConfirm} />}</DialogContent>
    </Dialog>
  )
}

function AudienceDialogBody({ app, onClose, onConfirm }: { app: CatalogApp; onClose: () => void; onConfirm: (id: string, a: Audience[] | undefined) => void }) {
  const { devices } = useStore()
  const cur = toChoice(app.audience)
  const [next, setNext] = useState<AudienceChoice>(cur)
  const [ack, setAck] = useState(false)
  const { losing } = impact(app, devices, next)
  const changed = next !== cur
  const needsAck = losing.length > 0
  const eligible = devices.filter((d) => app.platforms.includes(d.platform))

  // Per role: how many devices, and whether they keep, gain or lose the app.
  const rows = (['teacher', 'student'] as Audience[]).map((role) => {
    const n = eligible.filter((d) => d.audience === role).length
    const before = sees(cur, role)
    const after = sees(next, role)
    const effect = before === after ? (after ? 'Keeps access' : 'No access') : after ? 'Gains access' : 'Loses access'
    return { role, n, effect, loses: before && !after, gains: !before && after }
  })

  return (
    <>
      <DialogHeader className="gap-1">
        <div className="flex items-center gap-3">
          <AppLogo name={app.name} size={36} />
          <div className="min-w-0">
            <DialogTitle className="text-base">Who can see {app.name}</DialogTitle>
            <DialogDescription className="text-xs">Takes effect on devices after you publish.</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      {/* Grouped list, one row per choice: neutral, a check marks the pick. */}
      <div role="radiogroup" aria-label="Who sees it" className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">
        {(Object.keys(CHOICE_COPY) as AudienceChoice[]).map((c) => {
          const M = AUDIENCE_META[c]
          const on = next === c
          return (
            <button key={c} type="button" role="radio" aria-checked={on} onClick={() => { setNext(c); setAck(false) }}
              className={cn('flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors', on ? 'bg-slate-50' : 'hover:bg-slate-50/60')}>
              <M.icon className={cn('size-4 shrink-0', on ? 'text-slate-900' : 'text-slate-400')} />
              <span className="min-w-0 flex-1">
                <span className={cn('block text-sm', on ? 'font-medium text-slate-900' : 'text-slate-700')}>{CHOICE_COPY[c].title}</span>
                <span className="block text-xs text-slate-500">{CHOICE_COPY[c].sub}</span>
              </span>
              {c === cur && <span className="text-[11px] text-slate-400">Current</span>}
              <span className="flex size-4 items-center justify-center">{on && <Check className="size-4 text-slate-900" strokeWidth={2.5} />}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence initial={false}>
        {changed && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="pt-1">
              <p className="mb-2 text-xs font-medium text-slate-500">What changes</p>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100 border-y border-slate-100">
                  {rows.map((r) => {
                    const M = AUDIENCE_META[r.role]
                    return (
                      <tr key={r.role}>
                        <td className="py-2 pr-3"><span className="inline-flex items-center gap-2 text-slate-700"><M.icon className="size-3.5 text-slate-400" />{M.label}</span></td>
                        <td className="py-2 pr-3 tabular-nums text-slate-500">{r.n} {r.n === 1 ? 'device' : 'devices'}</td>
                        <td className={cn('py-2', r.loses ? 'font-medium text-slate-900' : 'text-slate-500')}>
                          <span className="inline-flex items-center gap-1.5">
                            {r.loses && <span className="size-1.5 rounded-full bg-amber-500" />}
                            {r.gains && <span className="size-1.5 rounded-full bg-emerald-500" />}
                            {r.effect}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {needsAck && <p className="mt-2 text-xs leading-relaxed text-slate-500">The app disappears from their portal, and installed copies are removed at the next sync.</p>}
              {app.featured && next !== 'all' && <p className="mt-1 text-xs text-slate-500">It stays featured for {next === 'teacher' ? 'teachers' : 'students'}.</p>}
              {needsAck && (
                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <Checkbox checked={ack} onCheckedChange={(v) => setAck(!!v)} />
                  Remove it from {losing.length} {losing.length === 1 ? 'device' : 'devices'}
                </label>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button disabled={!changed || (needsAck && !ack)} className="bg-slate-900 text-white hover:bg-slate-800" onClick={() => { onConfirm(app.id, fromChoice(next)); onClose() }}>
          {changed ? 'Save change' : 'No change'}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Removing an app is permanent for devices, so it gets the same confirm treatment. */
export function RemoveDialog({ app, onClose, onConfirm }: { app: CatalogApp | null; onClose: () => void; onConfirm: (id: string) => void }) {
  const { devices } = useStore()
  const affected = app ? devices.filter((d) => app.platforms.includes(d.platform) && sees(toChoice(app.audience), d.audience)) : []
  return (
    <Dialog open={!!app} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        {app && (
          <>
            <DialogHeader>
              <div className="mb-1 flex items-center gap-3">
                <AppLogo name={app.name} size={36} />
                <div><DialogTitle className="text-base">Remove {app.name}?</DialogTitle><DialogDescription className="text-xs">From the catalog, after you publish.</DialogDescription></div>
              </div>
            </DialogHeader>
            <p className="text-sm text-slate-600">
              {affected.length ? <><b className="text-slate-900">{people(affected)}</b> will no longer see it, and installed copies are removed at their next sync.</> : 'No current device has access to it.'} Pending requests for it stay in Approvals.
            </p>
            <DialogFooter>
              <Button variant="ghost" onClick={onClose}>Keep it</Button>
              <Button variant="outline" className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => { onConfirm(app.id); onClose() }}>Remove app</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** One menu for both list and card views so neither view is missing an action. */
export function AppMenu({ app, onFeature, onAudience, onRemove }: { app: CatalogApp; onFeature: () => void; onAudience: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${app.name}`}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={onFeature}><Star className={app.featured ? 'fill-amber-400 text-amber-400' : ''} /> {app.featured ? 'Remove from featured' : 'Feature this app'}</DropdownMenuItem>
        <DropdownMenuItem onSelect={onAudience}><Users /> Change who sees it…</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}><Trash2 /> Remove from catalog…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Star toggle shared by both views. */
export function FeatureStar({ app, onClick }: { app: CatalogApp; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={app.featured ? `Unfeature ${app.name}` : `Feature ${app.name}`} aria-pressed={!!app.featured} className="rounded-md p-1.5 transition-colors hover:bg-amber-50">
      <motion.span key={String(app.featured)} initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} className="block">
        <Star className={app.featured ? 'size-4 fill-amber-400 text-amber-400' : 'size-4 text-slate-300 hover:text-amber-400'} />
      </motion.span>
    </button>
  )
}
