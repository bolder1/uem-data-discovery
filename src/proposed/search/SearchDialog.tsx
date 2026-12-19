import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileCog, LayoutGrid, MonitorSmartphone, Search, Settings, type LucideIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { inventory } from '@/data/deviceInventory'
import { useWindowsPolicies } from '@/store/WindowsPolicyContext'
import { useProfiles } from '@/store/ProfilesContext'
import { buildIndex, search, type SearchItem, type SearchKind } from './searchIndex'

const GROUPS: { kind: SearchKind; label: string; icon: LucideIcon }[] = [
  { kind: 'page', label: 'Pages', icon: LayoutGrid },
  { kind: 'setting', label: 'Settings', icon: Settings },
  { kind: 'device', label: 'Devices', icon: MonitorSmartphone },
  { kind: 'policy', label: 'Policies and profiles', icon: FileCog },
]

/** Ctrl+K / Cmd+K from anywhere in Proposed, or the top bar's search box. */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate()
  const { policies } = useWindowsPolicies()
  const { configProfiles } = useProfiles()
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onOpenChange])

  const index = useMemo(
    () => (open ? buildIndex({ devices: inventory, windowsPolicies: policies, appleProfiles: configProfiles }) : []),
    [open, policies, configProfiles],
  )
  const results = useMemo(() => search(index, query), [index, query])
  // Results in display order, so arrow keys walk them as drawn.
  const ordered = GROUPS.flatMap((g) => results.filter((r) => r.kind === g.kind))

  const go = (item: SearchItem) => {
    onOpenChange(false)
    setQuery('')
    navigate(item.to)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (!v) setQuery('')
      }}
    >
      <DialogContent showCloseButton={false} className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setCursor(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setCursor((c) => Math.min(c + 1, ordered.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setCursor((c) => Math.max(c - 1, 0))
              } else if (e.key === 'Enter' && ordered[cursor]) {
                e.preventDefault()
                go(ordered[cursor])
              }
            }}
            placeholder="Search devices, policies, settings…"
            aria-label="Search"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Esc</kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {query.trim() === '' && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Type a page, device name, serial, policy or setting.</p>
          )}
          {query.trim() !== '' && ordered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matches for “{query.trim()}”.</p>
          )}
          {GROUPS.map((g) => {
            const items = ordered.filter((r) => r.kind === g.kind)
            if (items.length === 0) return null
            return (
              <div key={g.kind} className="py-1">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</p>
                {items.map((item) => {
                  const on = ordered[cursor]?.id === item.id
                  const Icon = g.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={on}
                      onMouseEnter={() => setCursor(ordered.indexOf(item))}
                      onClick={() => go(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm',
                        on ? 'bg-brand/5 text-brand' : 'text-foreground',
                      )}
                    >
                      <Icon className={cn('size-4 shrink-0', on ? 'text-brand' : 'text-muted-foreground')} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.hint && <span className="shrink-0 text-xs text-muted-foreground">{item.hint}</span>}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
