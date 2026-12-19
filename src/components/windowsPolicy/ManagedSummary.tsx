// Read-only list of what a category manages, grouped by section. Used on the
// Review step and the policy detail page.
import { Ban, Check, Minus } from 'lucide-react'
import { sectionIcon, windowsApp, type CategoryDef, type CategorySettings, type SettingDef, type Value } from '@/data/windowsPolicySchema'
import { AppIcon } from '@/components/applicationManagement/AppIcon'
import { formatValue, managedSettings } from '@/lib/windowsPolicy'
import { cn } from '@/lib/utils'

// Same quiet tones the editor's Allow / Block toggle uses, so a value reads the
// same on Review as where it was set.
const TONE: Record<string, { cls: string; icon: typeof Check }> = {
  allow: { cls: 'bg-success-50 text-success-700 ring-success-200', icon: Check },
  block: { cls: 'bg-danger-50 text-danger-700 ring-danger-200', icon: Ban },
}

export function ManagedSummary({ category, values }: { category: CategoryDef; values: CategorySettings }) {
  const managed = managedSettings(category, values)
  if (managed.length === 0) return <p className="text-sm text-muted-foreground">Nothing configured yet</p>

  const groups = category.sections
    .map((s) => ({ section: s, rows: managed.filter((m) => s.settings.includes(m.setting)) }))
    .filter((g) => g.rows.length > 0)

  return (
    <div className="space-y-4">
      {groups.map(({ section, rows }) => {
        const Icon = sectionIcon(category, section)
        return (
          <div key={section.id}>
            {groups.length > 1 && (
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="size-3.5" />
                {section.title}
              </p>
            )}
            <dl className="divide-y rounded-lg border">
              {rows.map(({ setting, value }) => (
                <div key={setting.id} className="grid gap-x-6 gap-y-1 px-3 py-2 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center">
                  <dt className="text-muted-foreground">{setting.label}</dt>
                  <dd className="text-foreground">{renderValue(setting, value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      })}
    </div>
  )
}

const pill = 'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1'

function renderValue(setting: SettingDef, value: Value) {
  // Apps: each with its logo.
  const isApp = setting.kind === 'appList' || setting.id === 'app'
  const apps = isApp ? (Array.isArray(value) ? value : [String(value)]).map(windowsApp) : []
  if (isApp && apps.every(Boolean)) {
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

  // Allow / Block: coloured, with the same icon as the editor.
  const tone = typeof value === 'string' && setting.kind === 'toggle' ? TONE[value] : undefined
  if (tone) {
    return (
      <span className={cn(pill, tone.cls)}>
        <tone.icon className="size-3" />
        {formatValue(setting, value)}
      </span>
    )
  }

  // Checkbox: On / Off.
  if (typeof value === 'boolean') {
    const Icon = value ? Check : Minus
    return (
      <span className={cn(pill, 'bg-secondary text-foreground ring-border')}>
        <Icon className="size-3" />
        {value ? 'On' : 'Off'}
      </span>
    )
  }

  // Lists: one chip each.
  if (Array.isArray(value)) {
    return (
      <span className="flex flex-wrap gap-1">
        {value.map((v) => (
          <span key={v} className={cn(pill, 'bg-secondary font-normal text-foreground ring-border')}>
            {formatValue(setting, [v])}
          </span>
        ))}
      </span>
    )
  }

  return <span className="font-medium tabular-nums">{formatValue(setting, value)}</span>
}
