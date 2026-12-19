// The welcome page's right panel: a product window that cycles through what the
// console does (device compliance, incidents, sensitive data, cloud apps), with
// a caption and slide dots under it. Shows the product working, not a drawing.
// The window is built from theme tokens, so it follows the Current and IDP looks.
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  AlertTriangle, Cloud, CloudCog, FileSearch, FileLock2, Laptop, ShieldCheck, Usb, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/** ok = fine (brand dot), watch = needs a look (gray), stop = blocked or failing (dark). */
type Tone = 'ok' | 'watch' | 'stop'
type Row = [main: string, meta: string, tone: Tone, status: string, seen: string]

interface Slide {
  window: string
  WindowIcon: LucideIcon
  columns: [string, string, string, string]
  rows: Row[]
  CaptionIcon: LucideIcon
  title: string
  line: string
}

const SLIDES: Slide[] = [
  {
    window: 'Device compliance', WindowIcon: ShieldCheck,
    columns: ['Device', 'OS', 'Status', 'Seen'],
    rows: [
      ['FIN-LT-0142', 'Windows 11', 'ok', 'Compliant', '2m ago'],
      ['ENG-MB-0087', 'macOS 15', 'watch', 'Update due', '5m ago'],
      ['OPS-LT-0311', 'Windows 11', 'ok', 'Compliant', '6m ago'],
      ['HR-LT-0029', 'Windows 10', 'stop', 'Not encrypted', '9m ago'],
      ['ENG-MB-0102', 'macOS 15', 'ok', 'Compliant', '12m ago'],
      ['SAL-LT-0450', 'Windows 11', 'ok', 'Compliant', '14m ago'],
      ['FIN-LT-0157', 'Windows 11', 'ok', 'Compliant', '18m ago'],
    ],
    CaptionIcon: Laptop,
    title: 'Every device, checked all the time',
    line: 'Encryption, passcodes and updates are verified each time a device checks in.',
  },
  {
    window: 'Incidents', WindowIcon: AlertTriangle,
    columns: ['Event', 'User', 'Action', 'Time'],
    rows: [
      ['USB copy · payroll.xlsx', 'r.mehta', 'stop', 'Blocked', '1m ago'],
      ['Upload to personal Drive', 'a.khan', 'stop', 'Blocked', '4m ago'],
      ['Email with 14 PAN numbers', 's.iyer', 'watch', 'Flagged', '7m ago'],
      ['Print · contract.pdf', 'j.das', 'ok', 'Allowed', '11m ago'],
      ['USB copy · deck.pptx', 'm.roy', 'ok', 'Allowed', '15m ago'],
      ['Upload to WeTransfer', 'k.bose', 'stop', 'Blocked', '19m ago'],
    ],
    CaptionIcon: Usb,
    title: 'Leaks stopped at the endpoint',
    line: 'Copies to USB, uploads and emails with sensitive data are blocked or flagged.',
  },
  {
    window: 'Sensitive data', WindowIcon: FileSearch,
    columns: ['File', 'Found', 'Risk', 'Seen'],
    rows: [
      ['customers_q3.csv', 'Personal data', 'stop', 'High', '3m ago'],
      ['invoices/2026/', 'Card numbers', 'stop', 'High', '8m ago'],
      ['onboarding.docx', 'PAN', 'watch', 'Medium', '10m ago'],
      ['deploy-keys.txt', 'Secrets', 'stop', 'High', '16m ago'],
      ['meeting-notes.md', 'Email addresses', 'ok', 'Low', '20m ago'],
      ['salary_bands.xlsx', 'Personal data', 'watch', 'Medium', '24m ago'],
    ],
    CaptionIcon: FileLock2,
    title: 'Know where sensitive files live',
    line: 'Scans find personal data, card numbers and secrets across devices and drives.',
  },
  {
    window: 'Cloud apps', WindowIcon: Cloud,
    columns: ['App', 'Users', 'Status', 'Seen'],
    rows: [
      ['Google Drive', '412', 'ok', 'Sanctioned', '1m ago'],
      ['Slack', '389', 'ok', 'Sanctioned', '2m ago'],
      ['WeTransfer', '23', 'stop', 'Unsanctioned', '6m ago'],
      ['Dropbox', '41', 'watch', 'In review', '9m ago'],
      ['Notion', '76', 'ok', 'Sanctioned', '13m ago'],
      ['Zoom', '298', 'ok', 'Sanctioned', '17m ago'],
    ],
    CaptionIcon: CloudCog,
    title: 'See every cloud app in use',
    line: 'Approved apps stay open. Risky ones go to review before anyone loses access.',
  },
]

const DOT: Record<Tone, string> = { ok: 'bg-brand', watch: 'bg-muted-foreground/60', stop: 'bg-foreground' }
const ROTATE_MS = 5000

function ProductWindow({ slide }: { slide: Slide }) {
  const { WindowIcon } = slide
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-card text-foreground shadow-2xl shadow-black/30 idp:rounded-xl">
      <div className="flex items-center gap-1.5 border-b px-4 py-3">
        {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-muted-foreground/25" />)}
        <span className="ml-3 flex items-center gap-1.5 text-sm font-semibold">
          <WindowIcon className="size-4 text-brand" />{slide.window}
        </span>
      </div>
      {/* Rows fade toward the bottom, like a list that keeps going. */}
      <div className="[mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
        <table className="w-full table-fixed text-xs">
          <thead>
            <tr className="border-b text-muted-foreground idp:h-head idp:bg-muted idp:text-[13px]">
              <th className="w-[36%] px-4 py-2 text-left font-medium">{slide.columns[0]}</th>
              <th className="px-2 py-2 text-left font-medium">{slide.columns[1]}</th>
              <th className="px-2 py-2 text-left font-medium">{slide.columns[2]}</th>
              <th className="w-20 px-4 py-2 text-left font-medium">{slide.columns[3]}</th>
            </tr>
          </thead>
          <tbody>
            {slide.rows.map(([main, meta, tone, status, seen], i) => (
              <motion.tr key={main} className="border-b last:border-0 idp:h-row idp:border-border-subtle idp:text-[13px]"
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.25 }}>
                <td className="truncate px-4 py-2.5 font-medium">{main}</td>
                <td className="truncate px-2 py-2.5 text-muted-foreground">{meta}</td>
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className={cn('size-1.5 shrink-0 rounded-full', DOT[tone])} />{status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-muted-foreground">{seen}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ProductShowcase() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const slide = SLIDES[index]
  const { CaptionIcon } = slide

  // Cycle on a timer; hold while the pointer or focus is on the panel, and never
  // auto-advance for people who asked for reduced motion (the dots still work).
  useEffect(() => {
    if (paused || reduce) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), ROTATE_MS)
    return () => clearTimeout(t)
  }, [index, paused, reduce])

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-[#0B1F4D] p-8"
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
      <div className="flex flex-1 items-center">
        <AnimatePresence mode="wait">
          <motion.div key={index} className="w-full" aria-hidden
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: reduce ? 0 : 0.35, ease: 'easeOut' }}>
            <ProductWindow slide={slide} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-8" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={index} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}>
            <span className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-white">
              <CaptionIcon className="size-5" />
            </span>
            <p className="mt-4 text-base font-semibold text-white">{slide.title}</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-white/70">{slide.line}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex gap-1.5">
          {SLIDES.map((s, i) => (
            <button key={s.window} type="button" onClick={() => setIndex(i)} aria-label={`Show ${s.window}`} aria-current={i === index}
              className={cn('h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/30 hover:bg-white/60')} />
          ))}
        </div>
      </div>
    </div>
  )
}
