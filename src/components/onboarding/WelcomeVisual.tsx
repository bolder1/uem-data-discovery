// The picture beside the welcome questions. It redraws on every click so the
// admin sees what their answers mean. Every version so far stays selectable from the
// Prototype panel for review: product showcase (default), ink, enterprise (animated), flat, tiles, map.
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { FileLock2, Monitor, MonitorSmartphone, ShieldHalf } from 'lucide-react'
import { PRIORITY_ICON } from './meta'
import { OsLogo } from '@/components/common'
import { cn } from '@/lib/utils'
import { PLATFORMS } from '@/lib/gettingStarted'
import { FLEET, PRIORITIES, type Answers, type Fleet } from '@/lib/onboarding'
import entProtect from '@/assets/onboarding/enterprise/protect.svg?raw'
import entDevices from '@/assets/onboarding/enterprise/devices.svg?raw'
import entFleet from '@/assets/onboarding/enterprise/fleet.svg?raw'
import entPriorities from '@/assets/onboarding/enterprise/priorities.svg?raw'
import inkProtect from '@/assets/onboarding/ink/protect.svg'
import inkDevices from '@/assets/onboarding/ink/devices.svg'
import inkFleet from '@/assets/onboarding/ink/fleet.svg'
import inkPriorities from '@/assets/onboarding/ink/priorities.svg'
import flatProtect from '@/assets/onboarding/flat/protect.svg'
import flatDevices from '@/assets/onboarding/flat/devices.svg'
import flatFleet from '@/assets/onboarding/flat/fleet.svg'
import flatPriorities from '@/assets/onboarding/flat/priorities.svg'
import './welcome-art.css'
import { useWelcomeVisual } from '@/lib/designVariant'
import { ProductShowcase } from './ProductShowcase'

const DOTS: Record<Fleet, number> = { small: 2, medium: 4, large: 7 }
const spring = { type: 'spring', stiffness: 260, damping: 24 } as const

/** One line that says back what the answers add up to. */
function summary(a: Answers) {
  const parts: string[] = []
  if (a.platforms.length) parts.push(`${a.platforms.length} platform${a.platforms.length > 1 ? 's' : ''}`)
  if (a.fleet) parts.push(`${FLEET.find((f) => f.id === a.fleet)!.label.toLowerCase()} devices`)
  if (a.protect.includes('dlp')) parts.push('data protection')
  if (a.protect.includes('mdm')) parts.push('device management')
  return parts.length ? parts.join(' · ') : 'Your answers shape this picture'
}

/* ── map ─────────────────────────────────────────────── */

const C = 220
const R = 150
const angle = (i: number) => ((-90 + i * 72) * Math.PI) / 180

function FleetMap({ a, step }: { a: Answers; step: number }) {
  const dlp = a.protect.includes('dlp')
  const mdm = a.protect.includes('mdm')
  const dots = a.fleet ? DOTS[a.fleet] : 1
  return (
    <svg viewBox="0 0 440 440" className="w-full max-w-[540px]" role="img" aria-label={`Your setup: ${summary(a)}`}>
      {/* data protection: a slow orbit around the org */}
      <AnimatePresence>
        {dlp && (
          <motion.circle key="dlp" cx={C} cy={C} r={78} fill="none" stroke="var(--color-brand)" strokeWidth={1.5} strokeDasharray="4 6"
            initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 0.7, scale: 1, rotate: 360 }} exit={{ opacity: 0, scale: 0.6 }}
            transition={{ opacity: { duration: 0.3 }, scale: spring, rotate: { duration: 40, repeat: Infinity, ease: 'linear' } }}
            style={{ transformOrigin: `${C}px ${C}px` }} />
        )}
        {mdm && (
          <motion.circle key="mdm" cx={C} cy={C} r={62} fill="var(--color-brand)" fillOpacity={0.06} stroke="var(--color-brand)" strokeOpacity={0.25}
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={spring}
            style={{ transformOrigin: `${C}px ${C}px` }} />
        )}
      </AnimatePresence>

      {/* platforms around the org; chosen ones connect and bring their devices */}
      {PLATFORMS.map((p, i) => {
        const on = a.platforms.includes(p.id)
        const x = C + R * Math.cos(angle(i))
        const y = C + R * Math.sin(angle(i))
        const focus = step === 1 || on
        return (
          <g key={p.id}>
            <motion.line x1={C} y1={C} x2={x} y2={y} stroke={on ? 'var(--color-brand)' : 'var(--color-border)'} strokeWidth={on ? 1.5 : 1}
              strokeDasharray={on ? undefined : '3 5'} initial={false} animate={{ pathLength: on ? 1 : 1, opacity: on ? 0.8 : focus ? 0.6 : 0.3 }} />
            {on && Array.from({ length: dots }, (_, d) => {
              // A tidy block of up to 4 per row, just outside the platform, facing away from the org.
              const row = Math.floor(d / 4)
              const inRow = Math.min(4, dots - row * 4)
              const along = (d % 4) - (inRow - 1) / 2
              const t = angle(i)
              const out = 56 + row * 14
              const dx = x + out * Math.cos(t) - along * 15 * Math.sin(t)
              const dy = y + out * Math.sin(t) + along * 15 * Math.cos(t)
              return (
                <motion.circle key={`${p.id}-${d}-${dots}`} cx={dx} cy={dy} r={5.5}
                  fill="var(--color-muted-foreground)" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 0.7, scale: 1 }}
                  transition={{ ...spring, delay: 0.05 * d }} style={{ transformOrigin: `${dx}px ${dy}px` }} />
              )
            })}
            <motion.g initial={false} animate={{ scale: on ? 1 : 0.86, opacity: on ? 1 : focus ? 0.55 : 0.3 }} transition={spring}
              style={{ transformOrigin: `${x}px ${y}px` }}>
              <circle cx={x} cy={y} r={30} fill="var(--color-card)" stroke={on ? 'var(--color-brand)' : 'var(--color-border)'}
                strokeWidth={on ? 1.5 : 1} strokeDasharray={on ? undefined : '4 4'} />
              <foreignObject x={x - 12} y={y - 12} width={24} height={24}><OsLogo platform={p.id} muted={!on} className="size-6" /></foreignObject>
            </motion.g>
          </g>
        )
      })}

      {/* priorities orbit close to the org */}
      <AnimatePresence>
        {a.priorities.map((id, k) => {
          const t = ((-60 + k * 60) * Math.PI) / 180
          const px = C + 104 * Math.cos(t)
          const py = C + 104 * Math.sin(t) + 6
          const Icon = PRIORITY_ICON[id]
          return (
            <motion.g key={id} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }}
              transition={spring} style={{ transformOrigin: `${px}px ${py}px` }}>
              <circle cx={px} cy={py} r={14} fill="var(--color-brand)" />
              <foreignObject x={px - 8} y={py - 8} width={16} height={16}><Icon className="size-4 text-white" aria-hidden /></foreignObject>
            </motion.g>
          )
        })}
      </AnimatePresence>

      {/* the org */}
      <rect x={C - 34} y={C - 34} width={68} height={68} rx={18} fill="var(--color-brand)" />
      <foreignObject x={C - 14} y={C - 22} width={28} height={28}><ShieldHalf className="size-7 text-white" aria-hidden /></foreignObject>
      <text x={C} y={C + 22} textAnchor="middle" fontSize="12" fontWeight="600" fill="white">Acme</text>
    </svg>
  )
}

/* ── drawings, one per step ──────────────────────────── */
// Sets generated in Figma (file "UEM onboarding illustrations"). The enterprise
// set is inlined so its named layers can move on a loop (welcome-art.css); the
// earlier sets are plain images that drift as a whole.

const STEP_NAMES = ['protect', 'devices', 'fleet', 'priorities'] as const

const STEP_COPY = [
  { title: 'Protect data, devices, or both', line: 'Data protection stops leaks at the endpoint. Device management keeps every device locked down.' },
  { title: 'One console for every OS', line: 'Pick what your team uses today. You can add more at any time.' },
  { title: 'Sized to your fleet', line: 'Small teams install by hand. Bigger fleets get a bulk package.' },
  { title: 'Starter policies, ready to go', line: 'We’ll suggest policies for what you pick. Nothing turns on without you.' },
]

const ENTERPRISE = [entProtect, entDevices, entFleet, entPriorities]
const IMAGE_SETS = { ink: [inkProtect, inkDevices, inkFleet, inkPriorities], flat: [flatProtect, flatDevices, flatFleet, flatPriorities] }

const swap = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.25 } }

function Drawing({ kind, step }: { kind: 'enterprise' | 'ink' | 'flat'; step: number }) {
  return (
    <AnimatePresence mode="wait">
      {kind === 'enterprise' ? (
        // Our own Figma exports, checked for scripts and links before they were added.
        <motion.div key={`e${step}`} {...swap} aria-hidden className={cn('wa w-full', `wa-${STEP_NAMES[step]}`)}
          dangerouslySetInnerHTML={{ __html: ENTERPRISE[step] }} />
      ) : (
        <motion.img key={`${kind}${step}`} {...swap} src={IMAGE_SETS[kind][step]} alt="" draggable={false} className={cn('w-full select-none', kind === 'flat' && 'wa-still')} />
      )}
    </AnimatePresence>
  )
}

/* v1 — icon tiles that light up with your picks */
function Lit({ on, children, className }: { on: boolean; children: React.ReactNode; className?: string }) {
  return (
    <motion.div initial={false} animate={{ opacity: on ? 1 : 0.45, scale: on ? 1 : 0.96 }} transition={spring}
      className={cn('flex flex-col items-center justify-center gap-2 rounded-2xl border bg-card', on ? 'border-brand/40 shadow-sm' : 'border-dashed', className)}>
      {children}
    </motion.div>
  )
}

function Tiles({ a, step }: { a: Answers; step: number }) {
  const lit = a.fleet === 'large' ? 12 : a.fleet === 'medium' ? 7 : a.fleet === 'small' ? 3 : 0
  return (
    <AnimatePresence mode="wait">
      <motion.div key={step} {...swap} className="w-full max-w-sm">
        {step === 0 && (
          <div className="grid grid-cols-2 gap-4">
            <Lit on={a.protect.includes('dlp')} className="aspect-square"><FileLock2 className="size-10 text-brand" /><span className="text-sm font-medium">Data</span></Lit>
            <Lit on={a.protect.includes('mdm')} className="aspect-square"><MonitorSmartphone className="size-10 text-brand" /><span className="text-sm font-medium">Devices</span></Lit>
          </div>
        )}
        {step === 1 && (
          <div className="grid grid-cols-3 gap-3">
            {PLATFORMS.map((p) => (
              <Lit key={p.id} on={a.platforms.includes(p.id)} className="aspect-square">
                <OsLogo platform={p.id} muted={!a.platforms.includes(p.id)} className="size-9" />
                <span className="text-xs text-muted-foreground">{p.label}</span>
              </Lit>
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 12 }, (_, i) => (
              <motion.div key={i} initial={false} animate={{ opacity: i < lit ? 1 : 0.2 }} transition={{ delay: i * 0.03 }}
                className="flex aspect-square items-center justify-center rounded-xl border bg-card">
                <Monitor className={cn('size-6', i < lit ? 'text-brand' : 'text-muted-foreground')} />
              </motion.div>
            ))}
          </div>
        )}
        {step === 3 && (
          <div className="grid grid-cols-3 gap-3">
            {PRIORITIES.map((p) => {
              const Icon = PRIORITY_ICON[p.id]
              return (
                <Lit key={p.id} on={a.priorities.includes(p.id)} className="aspect-square p-2 text-center">
                  <Icon className="size-6 text-brand" />
                  <span className="text-2xs leading-tight text-muted-foreground">{p.label}</span>
                </Lit>
              )
            })}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

/* ── panel ───────────────────────────────────────────── */

export function WelcomeVisual({ answers, step }: { answers: Answers; step: number }) {
  const [kind] = useWelcomeVisual()
  if (kind === 'showcase') return <MotionConfig reducedMotion="user"><ProductShowcase /></MotionConfig>
  const copy = STEP_COPY[step]
  // Ink and enterprise sit on a bold navy panel with a light disc behind the
  // drawing; the older versions keep their light panel. Ink stays still.
  const bold = kind === 'enterprise' || kind === 'ink'
  const still = kind === 'ink'
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn('relative flex h-full flex-col overflow-hidden rounded-2xl p-8', bold ? 'bg-[#0B1F4D]' : 'bg-brand/[0.05]')}>
        <div className="relative flex flex-1 items-center justify-center">
          {(kind === 'enterprise' || kind === 'ink' || kind === 'flat') && (
            <div className="relative w-full max-w-[460px]">
              {!still && <motion.div aria-hidden className={cn('absolute left-1/2 top-1/2 size-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full', bold ? 'bg-[#E8F0FF]' : 'bg-brand/10')}
                animate={still ? undefined : { scale: [1, 1.03, 1] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />}
              <div className="relative"><Drawing kind={kind} step={step} /></div>
            </div>
          )}
          {kind === 'tiles' && <Tiles a={answers} step={step} />}
          {kind === 'map' && <FleetMap a={answers} step={step} />}
        </div>

        <div className="mx-auto w-full max-w-sm text-center">
          {kind === 'map' ? (
            <p className="text-sm text-muted-foreground">{summary(answers)}</p>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
                <p className={cn('text-base font-semibold', bold ? 'text-white' : 'text-foreground')}>{copy.title}</p>
                <p className={cn('mt-1 text-sm', bold ? 'text-white/70' : 'text-muted-foreground')}>{copy.line}</p>
              </motion.div>
            </AnimatePresence>
          )}
          <div className="mt-5 flex justify-center gap-1.5" aria-hidden>
            {STEP_COPY.map((_, i) => (
              <span key={i} className={cn('h-1.5 rounded-full transition-all duration-300', i === step ? 'w-5' : 'w-1.5',
                bold ? (i === step ? 'bg-[#F5A524]' : 'bg-white/30') : (i === step ? 'bg-brand' : 'bg-brand/25'))} />
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
