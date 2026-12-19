import { useState } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ViewMode = 'list' | 'cards'

/** Remembered per list. Phones default to cards (tables don't fit a thumb), larger screens to a list. */
export function useViewMode(key: string): [ViewMode, (m: ViewMode) => void] {
  const [mode, setMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(`ssp-view-${key}`) as ViewMode | null
    return saved ?? (window.matchMedia('(max-width: 767px)').matches ? 'cards' : 'list')
  })
  return [mode, (m) => { localStorage.setItem(`ssp-view-${key}`, m); setMode(m) }]
}

export function ViewToggle({ mode, onChange, className }: { mode: ViewMode; onChange: (m: ViewMode) => void; className?: string }) {
  return (
    <div className={cn('flex rounded-lg bg-slate-100 p-0.5', className)} role="radiogroup" aria-label="View">
      {([['list', List, 'List'], ['cards', LayoutGrid, 'Cards']] as const).map(([k, I, l]) => (
        <button key={k} type="button" role="radio" aria-checked={mode === k} aria-label={`${l} view`} title={`${l} view`} onClick={() => onChange(k)}
          className={cn('flex size-8 items-center justify-center rounded-md transition-colors', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          <I className="size-4" />
        </button>
      ))}
    </div>
  )
}
