// Read-only list of what a category manages, grouped by section. Used on the
// Review step and the policy detail page.
import type { CategoryDef, CategorySettings } from '@/data/windowsPolicySchema'
import { formatValue, managedSettings } from '@/lib/windowsPolicy'

export function ManagedSummary({ category, values }: { category: CategoryDef; values: CategorySettings }) {
  const managed = managedSettings(category, values)
  if (managed.length === 0) return <p className="text-sm text-muted-foreground">Nothing configured yet</p>

  const groups = category.sections
    .map((s) => ({ section: s, rows: managed.filter((m) => s.settings.includes(m.setting)) }))
    .filter((g) => g.rows.length > 0)

  return (
    <div className="space-y-4">
      {groups.map(({ section, rows }) => (
        <div key={section.id}>
          {groups.length > 1 && (
            <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">{section.title}</p>
          )}
          <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {rows.map(({ setting, value }) => (
              <div key={setting.id} className="contents">
                <dt className="text-muted-foreground">{setting.label}</dt>
                <dd className="text-foreground">{formatValue(setting, value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}
