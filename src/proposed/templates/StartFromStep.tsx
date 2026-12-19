import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MINIORANGE_TEMPLATES, savedTemplates, type PolicyTemplate } from '@/data/policyTemplates'

const BLANK = 'blank'

/** "Start from": Blank or a Windows template. Picking one replaces the draft's settings. */
export function StartFromStep({ value, onPick }: { value?: string; onPick: (t: PolicyTemplate | null) => void }) {
  const yours = savedTemplates().filter((t) => t.platform === 'windows')
  const store = MINIORANGE_TEMPLATES.filter((t) => t.platform === 'windows')
  const all = [...yours, ...store]
  return (
    <div className="space-y-1.5">
      <Label htmlFor="wp-start-from">Start from</Label>
      <p className="text-xs text-muted-foreground">A template fills in its settings. You can change any of them.</p>
      <Select value={value ?? BLANK} onValueChange={(id) => onPick(all.find((t) => t.id === id) ?? null)}>
        <SelectTrigger id="wp-start-from" className="w-full sm:w-80">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={BLANK}>Blank</SelectItem>
          {yours.length > 0 && (
            <SelectGroup>
              <SelectLabel>Your templates</SelectLabel>
              {yours.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectGroup>
          )}
          <SelectGroup>
            <SelectLabel>miniOrange templates</SelectLabel>
            {store.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
