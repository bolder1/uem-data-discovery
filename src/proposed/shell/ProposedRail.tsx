import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, ShieldHalf } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV, findRow, type NavRow, type NavSection } from './proposedNav'

const FOLDS_KEY = 'uem.proposedRail.folds'

function readFolds(): string[] {
  try {
    const raw = localStorage.getItem(FOLDS_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeFolds(folds: string[]) {
  try {
    localStorage.setItem(FOLDS_KEY, JSON.stringify(folds))
  } catch {
    /* storage blocked */
  }
}

/** Sections the rail hides, e.g. the portal when it is switched off in Settings. */
export type HiddenSections = ReadonlySet<NavSection['id']>

export function ProposedRailNav({
  onNavigate,
  hidden = new Set(),
}: {
  onNavigate?: () => void
  hidden?: HiddenSections
}) {
  const { pathname } = useLocation()
  const active = findRow(pathname)?.id
  const [folds, setFolds] = useState<string[]>(readFolds)

  const toggle = (id: string) => {
    const next = folds.includes(id) ? folds.filter((f) => f !== id) : [...folds, id]
    setFolds(next)
    writeFolds(next)
  }

  const sections = NAV.filter((s) => !hidden.has(s.id))
  const foot = sections.find((s) => s.id === 'foot')

  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
          <ShieldHalf className="size-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-foreground">miniOrange</p>
          <p className="text-xs text-muted-foreground">Endpoint Defence</p>
        </div>
      </div>

      <nav aria-label="Proposed console" className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {sections
          .filter((s) => s.id !== 'foot')
          .map((section) => {
            const folded = section.foldable && folds.includes(section.id)
            const holdsActive = section.rows.some((r) => r.id === active)
            return (
              <div key={section.id} className="space-y-0.5">
                {section.label && (
                  <button
                    type="button"
                    onClick={() => toggle(section.id)}
                    aria-expanded={!folded}
                    className="flex w-full items-center gap-1 rounded-md px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted transition-colors hover:text-foreground"
                  >
                    <span className="flex-1 text-left">{section.label}</span>
                    <ChevronDown className={cn('size-3.5 transition-transform', folded && '-rotate-90')} />
                  </button>
                )}
                {(!folded || holdsActive) &&
                  section.rows
                    .filter((r) => !folded || r.id === active)
                    .map((row) => (
                      <RailRow key={row.id} row={row} active={row.id === active} onNavigate={onNavigate} />
                    ))}
              </div>
            )
          })}
      </nav>

      {foot && (
        <div className="space-y-0.5 border-t border-sidebar-border px-3 py-3">
          {foot.rows.map((row) => (
            <RailRow key={row.id} row={row} active={row.id === active} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </>
  )
}

function RailRow({ row, active, onNavigate }: { row: NavRow; active: boolean; onNavigate?: () => void }) {
  const Icon = row.icon
  return (
    <Link
      to={row.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
        active
          ? 'bg-brand/5 font-medium text-brand'
          : 'text-sidebar-foreground hover:bg-secondary',
      )}
    >
      <Icon className={cn('size-4 shrink-0', active ? 'text-brand' : 'text-sidebar-muted')} />
      <span className="flex-1 truncate">{row.label}</span>
      {row.soon && (
        <span className="rounded-full border px-1.5 py-px text-[11px] font-medium text-muted-foreground">Soon</span>
      )}
    </Link>
  )
}

export function ProposedRail({ hidden }: { hidden?: HiddenSections }) {
  return (
    <aside className="hidden h-svh w-[260px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <ProposedRailNav hidden={hidden} />
    </aside>
  )
}
