import { motion } from 'motion/react'

/*
 * Small animated spot illustrations for empty and success states.
 * Style: line art (1.5px ink strokes), soft neutral fills, one accent colour, slow ambient motion.
 * Motion respects prefers-reduced-motion through the app's MotionConfig.
 */

const INK = '#1e293b'
const SOFT = '#f1f5f9'
const loop = (duration: number, delay = 0) => ({ duration, delay, repeat: Infinity, ease: 'easeInOut' as const })

/** Paper plane flying a dashed path to an app tile: "send a request". */
export function RequestArt({ accent = '#2563EB', size = 140 }: { accent?: string; size?: number }) {
  return (
    <svg viewBox="0 0 160 110" width={size} height={size * 0.69} fill="none" aria-hidden>
      {/* ground blob */}
      <ellipse cx="80" cy="98" rx="62" ry="7" fill={SOFT} />
      {/* app tile */}
      <motion.g animate={{ y: [0, -2, 0] }} transition={loop(3.2)}>
        <rect x="102" y="44" width="40" height="40" rx="11" fill="white" stroke={INK} strokeWidth="1.5" />
        <rect x="108" y="50" width="28" height="28" rx="7" fill={accent} opacity="0.14" />
        <motion.path d="M122 57v14M115 64h14" stroke={accent} strokeWidth="2.2" strokeLinecap="round" animate={{ scale: [1, 1.12, 1] }} style={{ transformOrigin: '122px 64px' }} transition={loop(2.4, 0.6)} />
      </motion.g>
      {/* dashed flight path */}
      <motion.path d="M20 70 C 40 30, 70 22, 96 46" stroke={INK} strokeOpacity="0.35" strokeWidth="1.3" strokeDasharray="3 5" strokeLinecap="round" animate={{ strokeDashoffset: [0, -16] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} />
      {/* plane */}
      <motion.g animate={{ x: [0, 4, 0], y: [0, -3, 0], rotate: [0, -3, 0] }} transition={loop(2.6)} style={{ transformOrigin: '52px 30px' }}>
        <path d="M36 34 L70 20 L58 46 L52 36 Z" fill="white" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M52 36 L70 20" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M52 36 L54 44" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M36 34 L52 36 L58 46" fill={accent} fillOpacity="0.18" />
      </motion.g>
      {/* sparkles */}
      {[[28, 22, 0], [86, 14, 0.8], [146, 30, 1.6]].map(([x, y, d]) => (
        <motion.path key={x} d={`M${x} ${y - 4}v8M${x - 4} ${y}h8`} stroke={accent} strokeWidth="1.5" strokeLinecap="round" animate={{ opacity: [0, 1, 0], scale: [0.6, 1, 0.6] }} style={{ transformOrigin: `${x}px ${y}px` }} transition={loop(2.4, d)} />
      ))}
    </svg>
  )
}

/** Magnifier drifting over empty shelves: "nothing found". */
export function SearchArt({ accent = '#2563EB', size = 140 }: { accent?: string; size?: number }) {
  return (
    <svg viewBox="0 0 160 110" width={size} height={size * 0.69} fill="none" aria-hidden>
      <ellipse cx="80" cy="98" rx="60" ry="7" fill={SOFT} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={30 + i * 34} y={54} width="28" height="28" rx="8" fill="white" stroke={INK} strokeOpacity={0.25 + i * 0.1} strokeWidth="1.5" strokeDasharray="3 4" />
      ))}
      <motion.g animate={{ x: [-14, 18, -14], rotate: [-6, 6, -6] }} transition={loop(5)} style={{ transformOrigin: '80px 40px' }}>
        <circle cx="74" cy="38" r="17" fill="white" stroke={INK} strokeWidth="1.5" />
        <circle cx="74" cy="38" r="11" fill={accent} fillOpacity="0.14" />
        <path d="M86 50 L98 62" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M68 32a8 8 0 0 1 7-3" stroke="white" strokeWidth="2" strokeLinecap="round" />
      </motion.g>
    </svg>
  )
}

/** A check in a circle with drifting confetti: "all done". */
export function DoneArt({ accent = '#059669', size = 120 }: { accent?: string; size?: number }) {
  const bits: [number, number, number, string][] = [[34, 30, 0, accent], [128, 26, 0.5, '#f59e0b'], [118, 76, 1, accent], [40, 80, 1.4, '#6366f1'], [80, 12, 0.8, '#f59e0b']]
  return (
    <svg viewBox="0 0 160 110" width={size} height={size * 0.69} fill="none" aria-hidden>
      <ellipse cx="80" cy="98" rx="46" ry="6" fill={SOFT} />
      {bits.map(([x, y, d, c]) => (
        <motion.rect key={`${x}-${y}`} x={x} y={y} width="6" height="3" rx="1.5" fill={c} animate={{ y: [0, 6, 0], rotate: [0, 90, 180], opacity: [0.9, 0.5, 0.9] }} style={{ transformOrigin: `${x + 3}px ${y + 1.5}px` }} transition={loop(3, d)} />
      ))}
      <motion.circle cx="80" cy="54" r="28" fill="white" stroke={INK} strokeWidth="1.5" initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} style={{ transformOrigin: '80px 54px' }} />
      <circle cx="80" cy="54" r="20" fill={accent} fillOpacity="0.14" />
      <motion.path d="M69 55 L77 63 L92 46" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.2 }} />
    </svg>
  )
}

/** Stacked link cards fanning out: "no bookmarks yet". */
export function LinksArt({ accent = '#2563EB', size = 140 }: { accent?: string; size?: number }) {
  return (
    <svg viewBox="0 0 160 110" width={size} height={size * 0.69} fill="none" aria-hidden>
      <ellipse cx="80" cy="98" rx="54" ry="7" fill={SOFT} />
      {[-10, 0, 10].map((r, i) => (
        <motion.g key={r} animate={{ rotate: [r * 0.6, r, r * 0.6] }} transition={loop(4, i * 0.3)} style={{ transformOrigin: '80px 90px' }}>
          <rect x="54" y={30 + i * 4} width="52" height="52" rx="10" fill="white" stroke={INK} strokeWidth="1.5" />
          {i === 2 && (
            <>
              <rect x="62" y="46" width="16" height="16" rx="5" fill={accent} fillOpacity="0.16" />
              <path d="M66 54h8M70 50l4 4-4 4" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M84 50h14M84 56h10" stroke={INK} strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </motion.g>
      ))}
    </svg>
  )
}
