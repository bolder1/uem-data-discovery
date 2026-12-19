// A list whose search or filters leave nothing: say what narrowed it, offer one way back (IDP NoMatches).
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from './EmptyState'

export function NoMatches({ noun, query, filtered, onClear, compact = true }: {
  /** Plural, lower case: "policies", "devices". */
  noun: string
  /** The search text, if any. */
  query?: string
  /** True when one or more filters are set. */
  filtered?: boolean
  onClear: () => void
  compact?: boolean
}) {
  const q = query?.trim()
  // Name the search when there is one (it is what the person typed); the button undoes exactly what narrowed the list.
  const title = q ? `No ${noun} match “${q}”` : `No ${noun} match these filters`
  const clearLabel = q && filtered ? 'Clear search and filters' : q ? 'Clear search' : 'Clear filters'
  return (
    <EmptyState icon={SearchX} title={title} compact={compact}
      action={<Button variant="outline" onClick={onClear}>{clearLabel}</Button>} />
  )
}
