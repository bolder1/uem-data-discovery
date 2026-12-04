// One category's settings as stacked section cards. With several sections each
// card folds open and shut (no side index), and every section has a collapsed
// Advanced group. Hidden (show-when) settings are not drawn, but their values
// stay in `values` so switching back restores them.
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Card } from '@/components/ui/card'
import type { CategoryDef, CategorySettings, SectionDef, Value } from '@/data/windowsPolicySchema'
import { isVisible } from '@/lib/windowsPolicy'
import { cn } from '@/lib/utils'
import { SettingRow, type SettingContext } from './SettingRow'

export function CategoryEditor({
  category,
  values,
  onChange,
  errors = {},
  context,
}: {
  category: CategoryDef
  values: CategorySettings
  onChange: (next: CategorySettings) => void
  errors?: Record<string, string>
  context?: SettingContext
}) {
  const set = (id: string, v: Value | undefined) => {
    const next = { ...values }
    if (v === undefined) delete next[id]
    else next[id] = v
    onChange(next)
  }
  const collapsible = category.sections.length > 1
  const setIn = (s: SectionDef) => s.settings.filter((d) => values[d.id] !== undefined).length
  // Start with the first section open, plus any that already hold a value.
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(category.sections.filter((s, i) => i === 0 || setIn(s) > 0).map((s) => s.id)),
  )
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="space-y-3">
      {category.sections.map((s) => (
        <SectionCard
          key={s.id}
          id={`section-${category.id}-${s.id}`}
          category={category}
          section={s}
          values={values}
          errors={errors}
          context={context}
          onSet={set}
          collapsible={collapsible}
          // A section with an error always shows, even if it was folded.
          open={!collapsible || open.has(s.id) || s.settings.some((d) => errors[d.id])}
          onToggle={() => toggle(s.id)}
          configuredCount={setIn(s)}
        />
      ))}
    </div>
  )
}

function SectionCard({
  id,
  category,
  section,
  values,
  errors,
  context,
  onSet,
  collapsible,
  open,
  onToggle,
  configuredCount,
}: {
  id: string
  category: CategoryDef
  section: SectionDef
  values: CategorySettings
  errors: Record<string, string>
  context?: SettingContext
  onSet: (id: string, v: Value | undefined) => void
  collapsible: boolean
  open: boolean
  onToggle: () => void
  configuredCount: number
}) {
  const visible = section.settings.filter((s) => isVisible(category, s, values))
  const main = visible.filter((s) => !s.advanced)
  const advanced = visible.filter((s) => s.advanced)
  // Open Advanced by default when something in it is already set or has an error.
  const [advOpen, setAdvOpen] = useState(() => advanced.some((s) => values[s.id] !== undefined))
  // An error inside Advanced always shows, even if the admin collapsed it.
  const expanded = advOpen || advanced.some((s) => errors[s.id])

  const row = (s: (typeof visible)[number]) => (
    <SettingRow
      key={s.id}
      setting={s}
      value={values[s.id]}
      error={errors[s.id]}
      context={context}
      onChange={(v) => onSet(s.id, v)}
    />
  )

  const heading = (
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-foreground">{section.title}</span>
      {section.description && <span className="mt-0.5 block text-xs text-muted-foreground">{section.description}</span>}
    </span>
  )

  // A category with one section: the page already names it and frames it, so
  // draw the settings straight onto it instead of a card inside a card.
  if (!collapsible) {
    return (
      <div id={id} className="scroll-mt-4">
        {section.description && <p className="text-xs text-muted-foreground">{section.description}</p>}
        <div className="divide-y">{main.map(row)}</div>
        {advanced.length > 0 && (
          <div className="mt-1 border-t pt-2">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setAdvOpen((o) => !o)}
              className="flex items-center gap-1.5 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
              Advanced ({advanced.length})
            </button>
            {expanded && <div className="divide-y">{advanced.map(row)}</div>}
          </div>
        )}
      </div>
    )
  }

  return (
    <Card id={id} className="scroll-mt-4 gap-0 overflow-hidden p-0">
      {collapsible ? (
        <h3>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={onToggle}
            className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-secondary/40"
          >
            {heading}
            {configuredCount > 0 && (
              <span className="shrink-0 rounded-full bg-secondary px-2 py-px text-[11px] font-medium text-secondary-foreground tabular-nums">
                {configuredCount} set
              </span>
            )}
            <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
          </button>
        </h3>
      ) : (
        <h3 className="flex px-5 pt-4">{heading}</h3>
      )}

      {open && (
        <div id={`${id}-body`} className={cn('px-5 pb-4', collapsible ? 'border-t' : 'pt-1')}>
          <div className="divide-y">{main.map(row)}</div>
          {advanced.length > 0 && (
            <div className="mt-1 border-t pt-2">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setAdvOpen((o) => !o)}
                className="flex items-center gap-1.5 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
                Advanced ({advanced.length})
              </button>
              {expanded && <div className="divide-y">{advanced.map(row)}</div>}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
