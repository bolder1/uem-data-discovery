// IDP bulk bar: a light card floating centred above the bottom while rows are selected.
// Count | actions | clear. Esc clears the selection.
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { clearsSelection } from '@/lib/selection'

export interface BulkAction {
  label: string
  onClick: () => void
  danger?: boolean
}

export function BulkBar({ count, actions, onClear }: { count: number; actions: BulkAction[]; onClear: () => void }) {
  useEffect(() => {
    if (!count) return
    const onKey = (e: KeyboardEvent) => { if (clearsSelection(e)) onClear() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [count, onClear])

  if (!count) return null
  return (
    <div role="region" aria-label="Bulk actions" data-slot="bulk-bar"
      className="fixed bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-card py-2 pr-2 pl-4 shadow-lg">
      <span className="text-sm font-semibold tabular-nums text-foreground" aria-live="polite">{`${count} selected`}</span>
      <span className="h-5 w-px bg-border" aria-hidden />
      <div className="flex items-center gap-1">
        {actions.map((a) => (
          <Button key={a.label} variant="ghost" size="sm" onClick={a.onClick}
            className={cn(a.danger && 'text-destructive hover:bg-destructive/10 hover:text-destructive')}>{a.label}</Button>
        ))}
      </div>
      <span className="h-5 w-px bg-border" aria-hidden />
      <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={onClear}><X /></Button>
    </div>
  )
}
