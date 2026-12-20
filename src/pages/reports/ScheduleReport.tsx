// UEM revamp → Reports → Schedule report. A stepper page (DESIGN.md: multi-step
// work is a page, not a drawer): which report → when → who → review. ?report=<id>
// preselects the report and starts on "When". Saving adds to the schedule store
// and returns to /reports/scheduled?created=<id>.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Search, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, Stepper } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { IDP_CHOICE_OFF, IDP_CHOICE_ON, IDP_FOCUS, IDP_PILL } from '@/components/ui/look'
import { useIsIdp } from '@/lib/look'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import {
  addSchedule, cadenceLabel, frequencies, nextRunFrom, reportAreas, reportById, reports, weekdays,
  type Frequency, type ReportFormat,
} from '@/data/reports'

const steps = [
  { key: 'report', label: 'Report' },
  { key: 'when', label: 'When' },
  { key: 'who', label: 'Who' },
  { key: 'review', label: 'Review' },
]
const times = ['06:00', '07:00', '08:00', '09:00', '12:00', '16:00', '18:00']
const monthDays = ['1', '15', 'Last day']
const ME = 'gautam'
const MY_EMAIL = 'gautam@acme.com'
const suggested = ['security-team@acme.com', 'it-leads@acme.com', 'audit@acme.com']
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border bg-card p-0.5">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
            className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', value === o ? 'bg-brand/10 font-medium text-brand idp:bg-brand-50 idp:text-brand-700' : 'text-muted-foreground hover:text-foreground')}>
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  )
}

/** `initialStep` opens a given step (tests only; the route passes nothing). */
export function ScheduleReport({ initialStep }: { initialStep?: number } = {}) {
  const navigate = useNavigate()
  const idp = useIsIdp()
  const [params] = useSearchParams()
  const preset = reportById(params.get('report'))
  const [step, setStep] = useState(initialStep ?? (preset ? 1 : 0))
  const [reportId, setReportId] = useState(preset?.id ?? '')
  const [query, setQuery] = useState('')
  const [frequency, setFrequency] = useState<Frequency>('Weekly')
  const [weekday, setWeekday] = useState<string>('Monday')
  const [monthDay, setMonthDay] = useState('1')
  const [time, setTime] = useState('09:00')
  const [format, setFormat] = useState<ReportFormat>('PDF')
  const [toMe, setToMe] = useState(true)
  const [recipients, setRecipients] = useState<string[]>([])
  const [draft, setDraft] = useState('')

  const report = reportById(reportId)
  const day = frequency === 'Weekly' ? weekday : frequency === 'Monthly' ? monthDay : undefined
  const cadence = { frequency, day, time }
  const everyone = [...(toMe ? [MY_EMAIL] : []), ...recipients.filter((r) => r !== MY_EMAIL)]
  const draftOk = isEmail(draft.trim())

  const addRecipient = (v: string) => {
    const e = v.trim().toLowerCase()
    if (!isEmail(e) || recipients.includes(e)) return
    setRecipients([...recipients, e])
    setDraft('')
  }

  const q = query.trim().toLowerCase()
  const groups = reportAreas
    .map((area) => ({ area, items: reports.filter((r) => r.area === area && (!q || `${r.name} ${r.description}`.toLowerCase().includes(q))) }))
    .filter((g) => g.items.length)

  const ready = [!!report, true, everyone.length > 0, true][step]

  const save = () => {
    if (!report) return
    const id = `sch-${Date.now().toString(36)}`
    const at = new Date().toISOString()
    addSchedule({
      id, reportId: report.id, ...cadence, format, recipients: everyone, nextRun: nextRunFrom(cadence),
      lastStatus: 'Not run yet', paused: false, createdBy: ME, createdAt: at, local: true,
    })
    navigate(`/reports/scheduled?created=${id}`)
  }

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: 'Scheduled reports', to: '/reports/scheduled' }, { label: 'Schedule report' }]}
        title="Schedule report"
        description="Have a report emailed on a regular schedule."
      />
      {/* IDP shows the stepper bare, as on Create policy. */}
      {idp
        ? <Stepper steps={steps} current={step} onStepClick={setStep} />
        : <Card className="px-6 py-4"><Stepper steps={steps} current={step} onStepClick={setStep} /></Card>}

      {step === 0 && (
        <div className="space-y-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a report" aria-label="Find a report" className="h-10 pl-9" />
          </div>
          {groups.map((g) => (
            <section key={g.area} className="space-y-2">
              <h2 className="text-sm font-semibold">{g.area}</h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((r) => {
                  const selected = r.id === reportId
                  return (
                    <button key={r.id} type="button" aria-pressed={selected} onClick={() => setReportId(r.id)}
                      className={cn('rounded-xl border bg-card p-4 text-left transition-colors', IDP_FOCUS, selected ? `border-brand/40 bg-brand/5 ${IDP_CHOICE_ON}` : `hover:border-foreground/20 ${IDP_CHOICE_OFF}`)}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium">{r.name}</p>
                        {selected && <Check className="size-4 shrink-0 text-brand" />}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
          {!groups.length && <p className="text-sm text-muted-foreground">No reports match “{query}”.</p>}
        </div>
      )}

      {step === 1 && (
        <Card className="max-w-3xl gap-6 p-6 idp:shadow-none">
          <Segmented label="How often" options={frequencies} value={frequency} onChange={setFrequency} />
          <div className="grid gap-4 sm:grid-cols-2">
            {frequency === 'Weekly' && (
              <div className="space-y-2">
                <Label htmlFor="s-day">Day</Label>
                <Select value={weekday} onValueChange={setWeekday}>
                  <SelectTrigger id="s-day" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{weekdays.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {frequency === 'Monthly' && (
              <div className="space-y-2">
                <Label htmlFor="s-mday">Day of the month</Label>
                <Select value={monthDay} onValueChange={setMonthDay}>
                  <SelectTrigger id="s-mday" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{monthDays.map((d) => <SelectItem key={d} value={d}>{d === 'Last day' ? 'Last day' : `Day ${d}`}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="s-time">Time</Label>
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger id="s-time" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{times.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Segmented label="Format" options={['PDF', 'CSV'] as const} value={format} onChange={setFormat} />
          <p className="text-sm text-muted-foreground" aria-live="polite">
            First send <span className="font-medium tabular-nums text-foreground">{formatDateTime(nextRunFrom(cadence))}</span>, tenant time.
          </p>
        </Card>
      )}

      {step === 2 && (
        <Card className="max-w-3xl gap-6 p-6 idp:shadow-none">
          <label className="flex items-center gap-3 rounded-lg border px-4 py-3 text-sm">
            <Checkbox checked={toMe} onCheckedChange={(v) => setToMe(v === true)} />
            <span className="flex-1">Send to me <span className="text-muted-foreground">({MY_EMAIL})</span></span>
          </label>
          <div className="space-y-2">
            <Label htmlFor="s-add">Add recipients</Label>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addRecipient(draft) }}>
              <Input id="s-add" type="email" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="name@acme.com" className="max-w-sm" />
              <Button type="submit" variant="outline" disabled={!draftOk}>Add</Button>
            </form>
            {draft.trim() && !draftOk && <p className="text-xs text-muted-foreground">Enter a full email address.</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              {suggested.filter((s) => !recipients.includes(s)).map((s) => (
                <button key={s} type="button" data-slot={idp ? 'pill' : undefined} onClick={() => addRecipient(s)} className={`rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground ${IDP_PILL} idp:bg-muted`}>+ {s}</button>
              ))}
            </div>
          </div>
          {recipients.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {recipients.map((r) => (
                <li key={r} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <span className="flex-1">{r}</span>
                  <Button variant="ghost" size="icon" className="size-7" aria-label={`Remove ${r}`} onClick={() => setRecipients(recipients.filter((x) => x !== r))}><X className="size-4" /></Button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {everyone.length ? <>Goes to <span className="font-medium tabular-nums text-foreground">{everyone.length}</span> {everyone.length === 1 ? 'recipient' : 'recipients'}.</> : 'Add at least one recipient.'}
          </p>
        </Card>
      )}

      {step === 3 && report && (
        <Card className="max-w-3xl p-6 idp:shadow-none">
          <dl className="divide-y">
            <Row label="Report">{report.name} · {report.area}</Row>
            <Row label="Frequency">{cadenceLabel(cadence)}</Row>
            <Row label="First send">{formatDateTime(nextRunFrom(cadence))}</Row>
            <Row label="Format">{format}</Row>
            <Row label="Recipients">{everyone.join(', ')}</Row>
          </dl>
          <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            Recipients get the report as it is at send time. Anyone outside acme.com sees the same data you do, so check the list.
          </p>
        </Card>
      )}

      <PageFooter>
        <Button variant="ghost" asChild><Link to="/reports/scheduled">Cancel</Link></Button>
        <div className="ml-auto flex items-center gap-2">
          {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < steps.length - 1 ? (
            <Button disabled={!ready} onClick={() => setStep(step + 1)}>Continue<ArrowRight className="size-4" /></Button>
          ) : (
            <Button onClick={save}>Schedule report</Button>
          )}
        </div>
      </PageFooter>
    </div>
  )
}
