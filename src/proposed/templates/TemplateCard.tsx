import { Apple, Eye, Monitor, Plus, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { templateSummary, type PolicyTemplate } from '@/data/policyTemplates'

/** One template: what it is, what it sets, and what you can do with it. */
export function TemplateCard({
  t,
  onPreview,
  onUse,
  onAdd,
  onDelete,
}: {
  t: PolicyTemplate
  onPreview: () => void
  onUse: () => void
  /** Store cards only. */
  onAdd?: () => void
  /** Your cards only. */
  onDelete?: () => void
}) {
  const PlatformIcon = t.platform === 'windows' ? Monitor : Apple
  const sets = templateSummary(t)
  return (
    <Card className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
          <PlatformIcon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{t.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge variant="outline">{t.platform === 'windows' ? 'Windows' : 'Apple'}</Badge>
            <Badge variant="secondary">{t.category}</Badge>
          </div>
        </div>
      </div>
      <p className="line-clamp-2 text-sm text-muted-foreground">{t.summary}</p>
      <p className="text-xs text-muted-foreground">
        {sets.length === 0 ? 'Starts empty' : sets.map((s) => `${s.category} · ${s.count} ${s.count === 1 ? 'setting' : 'settings'}`).join('  ·  ')}
      </p>
      <div className="mt-auto flex items-center gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={onUse}>Use</Button>
        <Button size="sm" variant="ghost" onClick={onPreview}><Eye /> Preview</Button>
        {onAdd && <Button size="sm" variant="ghost" className="ml-auto" onClick={onAdd}><Plus /> Add to yours</Button>}
        {onDelete && (
          <Button size="icon-sm" variant="ghost" className="ml-auto" aria-label={`Delete ${t.name}`} onClick={onDelete}>
            <Trash2 />
          </Button>
        )}
      </div>
    </Card>
  )
}
