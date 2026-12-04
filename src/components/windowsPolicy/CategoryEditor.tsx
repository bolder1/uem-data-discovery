// One category's settings as stacked section cards, with an in-page index
// and a collapsed Advanced group per section. Hidden (show-when) settings are
// not drawn, but their values stay in `values` so switching back restores them.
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
  flat = false,
}: {
  category: CategoryDef
  values: CategorySettings
  onChange: (next: CategorySettings) => void
  errors?: Record<string, string>
  context?: SettingContext
  /** Sections as plain groups with no index or cards, for use inside an accordion. */
  flat?: boolean
}) {
  const set = (id: string, v: Value | undefined) => {
    const next = { ...values }
    if (v === undefined) delete next[id]
    else next[id] = v
    onChange(next)
  }
  const multi = category.sections.length > 1 && !flat
  const anchor = (s: SectionDef) => `section-${category.id}-${s.id}`

  return (
    <div className={cn(multi && 'grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]')}>
      {multi && (
        <nav aria-label={`${category.label} sections`} className="hidden lg:block">
          <ol className="sticky top-4 space-y-0.5 text-sm">
            {category.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${anchor(s)}`} className="block rounded-md px-2 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className={cn(flat ? 'divide-y' : 'space-y-4')}>
        {category.sections.map((s) => (
          <SectionCard
            key={s.id}
            flat={flat}
            id={anchor(s)}
            category={category}
            section={s}
            values={values}
            errors={errors}
            context={context}
            onSet={set}
          />
        ))}
      </div>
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
  flat,
}: {
  flat: boolean
  id: string
  category: CategoryDef
  section: SectionDef
  values: CategorySettings
  errors: Record<string, string>
  context?: SettingContext
  onSet: (id: string, v: Value | undefined) => void
}) {
  const visible = section.settings.filter((s) => isVisible(category, s, values))
  const main = visible.filter((s) => !s.advanced)
  const advanced = visible.filter((s) => s.advanced)
  // Open Advanced by default when something in it is already set or has an error.
  const [open, setOpen] = useState(() => advanced.some((s) => values[s.id] !== undefined))
  // An error inside Advanced always shows, even if the admin collapsed it.
  const hasError = advanced.some((s) => errors[s.id])
  const expanded = open || hasError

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

  const Box = flat ? 'section' : Card
  return (
    <Box id={id} className={cn('scroll-mt-4 gap-0', flat ? 'py-5 first:pt-1 last:pb-1' : 'px-5 py-4')}>
      <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
      {section.description && <p className="mt-0.5 text-xs text-muted-foreground">{section.description}</p>}
      <div className="mt-1 divide-y">{main.map(row)}</div>
      {advanced.length > 0 && (
        <div className="mt-1 border-t pt-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-1.5 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
            Advanced ({advanced.length})
          </button>
          {expanded && <div className="divide-y">{advanced.map(row)}</div>}
        </div>
      )}
    </Box>
  )
}
