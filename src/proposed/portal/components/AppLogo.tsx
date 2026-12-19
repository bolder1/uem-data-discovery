import type { ReactNode } from 'react'
import { siAnki, siBlender, siArduino, siAudacity, siDeepl, siFirefoxbrowser, siGoogledrive, siGooglemeet, siGoogletranslate, siKrita, siLoom, siMiro, siPadlet, siReplit, siSafari, siTinkercad, siTrello, siWolfram, siApple, siFigma, siKahoot, siKhanacademy, siNotion, siQuizlet, siDiscord, siDuolingo, siGooglechrome, siGoogleclassroom, siPostman, siScratch, siSwift, siZoom, type SimpleIcon } from 'simple-icons'
import { cn } from '@/lib/utils'

// Real brand marks (simple-icons) on an app-icon tile. Apps simple-icons doesn't carry
// get a hand-drawn stand-in in the brand's colours; anything unknown gets a monogram.

type Logo = { bg: string; glyph: ReactNode }

const si = (icon: SimpleIcon, bg = `#${icon.hex}`, fg = '#fff'): Logo => ({
  bg,
  glyph: (
    <svg viewBox="0 0 24 24" className="size-[58%]" fill={fg} aria-hidden>
      <path d={icon.path} />
    </svg>
  ),
})

const svg = (children: ReactNode, size = '70%') => (
  <svg viewBox="0 0 24 24" style={{ width: size, height: size }} aria-hidden>
    {children}
  </svg>
)

const LOGOS: Record<string, Logo> = {
  'google classroom': si(siGoogleclassroom),
  zoom: si(siZoom),
  'zoom workplace': si(siZoom),
  'swift playgrounds': si(siSwift),
  scratch: si(siScratch, '#F7A428'),
  duolingo: si(siDuolingo),
  'google chrome': si(siGooglechrome, '#fff', '#4285F4'),
  discord: si(siDiscord),
  postman: si(siPostman),
  'khan academy': si(siKhanacademy),
  notion: si(siNotion, '#fff', '#000'),
  figma: si(siFigma, '#1E1E1E', '#fff'),
  quizlet: si(siQuizlet),
  'kahoot!': si(siKahoot),
  'desmos graphing': { bg: '#127A3E', glyph: svg(<path d="M3 17c3 0 4-10 9-10s6 10 9 10" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />, '64%') },
  'apple classroom': si(siApple, 'linear-gradient(160deg,#3a3a3c,#000)'),
  blender: si(siBlender, '#fff', '#E87D0D'),
  anki: si(siAnki, '#1d3a57', '#80C2EE'),
  firefox: si(siFirefoxbrowser, 'linear-gradient(160deg,#ff9a3c,#e0452b)'),
  safari: si(siSafari, '#fff', '#006CFF'),
  replit: si(siReplit, '#0E1525', '#F26207'),
  'arduino ide': si(siArduino),
  tinkercad: si(siTinkercad),
  'google meet': si(siGooglemeet, '#fff', '#00897B'),
  loom: si(siLoom),
  'google translate': si(siGoogletranslate),
  deepl: si(siDeepl),
  'wolfram alpha': si(siWolfram),
  audacity: si(siAudacity, 'linear-gradient(160deg,#2f3dd4,#0000a0)'),
  krita: si(siKrita, '#1E2E44', '#3BABFF'),
  'google drive': si(siGoogledrive, '#fff', '#1FA463'),
  trello: si(siTrello),
  padlet: si(siPadlet),
  miro: si(siMiro, '#FFD02F', '#050038'),
  // Stand-ins (not in simple-icons)
  'microsoft 365 education': {
    bg: '#fff',
    glyph: svg(<><rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" /><rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" /><rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" /><rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" /></>, '62%'),
  },
  'geogebra classic': {
    bg: '#fff',
    glyph: svg(<><ellipse cx="12" cy="12" rx="9" ry="7" fill="none" stroke="#666" strokeWidth="1.6" /><circle cx="5" cy="9" r="2.2" fill="#99F" stroke="#333" strokeWidth=".8" /><circle cx="16" cy="5.6" r="2.2" fill="#99F" stroke="#333" strokeWidth=".8" /><circle cx="20" cy="14" r="2.2" fill="#99F" stroke="#333" strokeWidth=".8" /><circle cx="9" cy="18.6" r="2.2" fill="#99F" stroke="#333" strokeWidth=".8" /></>),
  },
  garageband: {
    bg: 'linear-gradient(160deg,#ff9a3c,#e0452b)',
    glyph: svg(<path fill="#fff" d="M17.6 2.4l1.9 1.9-1.5 1.5.6.6-1 1-.6-.6-3.2 3.2a4 4 0 01-.5 4.9 3.5 3.5 0 01-2.7 1l-.2.1c-.4 1.6-1.4 3-3 3.5-1.9.6-4-.5-4.6-2.4-.6-1.9.5-4 2.4-4.6.3-.1.7-.2 1-.2a3.6 3.6 0 011-2.7 4 4 0 014.9-.5l3.2-3.2-.6-.6 1-1 .6.6z" />),
  },
  'canva for education': {
    bg: 'linear-gradient(135deg,#00c4cc,#7d2ae8)',
    glyph: <span className="font-[cursive] font-bold italic text-white" style={{ fontSize: '0.62em' }}>C</span>,
  },
  'minecraft education': {
    bg: '#8B5A2B',
    glyph: svg(<><rect x="2" y="2" width="20" height="20" fill="#8B5A2B" /><rect x="2" y="2" width="20" height="7" fill="#5DA130" /><rect x="5" y="9" width="3" height="3" fill="#5DA130" /><rect x="14" y="9" width="3" height="2" fill="#5DA130" /><rect x="9" y="14" width="3" height="3" fill="#6E4520" /><rect x="16" y="16" width="3" height="3" fill="#6E4520" /></>, '100%'),
  },
  'logger pro': {
    bg: '#1F4E8C',
    glyph: svg(<polyline points="3,17 8,11 12,14 17,6 21,9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />, '64%'),
  },
}

const PALETTE = ['#2563EB', '#0F766E', '#7C3AED', '#DB2777', '#EA580C', '#334155']
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export function hasRealLogo(name: string) {
  return name.trim().toLowerCase() in LOGOS
}

/** App icon for any app name: real logo when we have it, a monogram tile otherwise. */
export function AppLogo({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const logo = LOGOS[name.trim().toLowerCase()]
  const bg = logo?.bg ?? PALETTE[hash(name) % PALETTE.length]
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[23%] shadow-sm ring-1 ring-black/[0.08]', className)}
      style={{ width: size, height: size, background: bg, fontSize: size }}
      role="img"
      aria-label={`${name} logo`}
    >
      {logo ? logo.glyph : <span className="font-semibold text-white" style={{ fontSize: size * 0.42 }}>{name.trim().charAt(0).toUpperCase() || '?'}</span>}
      {/* soft top highlight, like an app icon */}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
    </span>
  )
}
