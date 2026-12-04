// Read-only list of what a category manages, grouped by section. Used on the
// Review step and the policy detail page.
import { windowsApp, type CategoryDef, type CategorySettings, type SettingDef, type Value } from '@/data/windowsPolicySchema'
import { AppIcon } from '@/components/applicationManagement/AppIcon'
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
                <dd className="text-foreground">{renderValue(setting, value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}

// App settings show each app with its logo; everything else is plain text.
function renderValue(setting: SettingDef, value: Value) {
  const isApp = setting.kind === 'appList' || setting.id === 'app'
  const apps = isApp ? (Array.isArray(value) ? value : [String(value)]).map(windowsApp) : []
  if (!isApp || apps.some((a) => !a)) return formatValue(setting, value)
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1.5">
      {apps.map((a) => (
        <span key={a!.id} className="inline-flex items-center gap-1.5">
          <AppIcon app={{ ...a!, platform: 'windows' }} size="xs" />
          {a!.name}
        </span>
      ))}
    </span>
  )
}
