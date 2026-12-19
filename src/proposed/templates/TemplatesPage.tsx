import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Search } from 'lucide-react'
import { useNavigate } from '@/lib/router'
import { PageHeader, EmptyState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { PolicyTemplate } from '@/data/policyTemplates'
import { useTemplates } from './useTemplates'
import { TemplateCard } from './TemplateCard'
import { TemplatePreviewSheet } from './TemplatePreviewSheet'

type Tab = 'yours' | 'store'
type Platform = 'all' | PolicyTemplate['platform']
const ALL = 'all'

/** Where "Use" opens: the create page for the template's platform, prefilled. */
function templateHref(t: PolicyTemplate) {
  return t.platform === 'windows'
    ? `/mdm/windows/policies/new?template=${t.id}`
    : `/mdm/apple/profiles/new?template=${t.id}`
}

export function TemplatesPage() {
  const navigate = useNavigate()
  const { yours, store, add, remove } = useTemplates()
  const [tab, setTab] = useState<Tab>(() => (yours.length > 0 ? 'yours' : 'store'))
  const [q, setQ] = useState('')
  const [platform, setPlatform] = useState<Platform>(ALL)
  const [category, setCategory] = useState(ALL)
  const [previewing, setPreviewing] = useState<PolicyTemplate | null>(null)
  const [deleting, setDeleting] = useState<PolicyTemplate | null>(null)
  const [undo, setUndo] = useState<{ id: string; name: string } | null>(null)

  useEffect(() => {
    if (!undo) return
    const t = setTimeout(() => setUndo(null), 6000)
    return () => clearTimeout(t)
  }, [undo])

  const list = tab === 'yours' ? yours : store
  const categories = useMemo(() => [...new Set(list.map((t) => t.category))].sort(), [list])
  const shown = list.filter(
    (t) =>
      (platform === ALL || t.platform === platform) &&
      (category === ALL || t.category === category) &&
      (!q.trim() || `${t.name} ${t.summary} ${t.category}`.toLowerCase().includes(q.trim().toLowerCase())),
  )
  const use = (t: PolicyTemplate) => navigate(templateHref(t))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Templates"
        description="Start a Windows policy or an Apple profile from settings that are already filled in."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setCategory(ALL) }}>
          <TabsList>
            <TabsTrigger value="yours">Your templates</TabsTrigger>
            <TabsTrigger value="store">miniOrange templates</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" className="pl-8" />
        </div>
        <Select value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
          <SelectTrigger className="w-40" aria-label="Platform"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All platforms</SelectItem>
            <SelectItem value="windows">Windows</SelectItem>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-44" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {tab === 'yours' && yours.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No templates of your own yet"
          description="Add one from miniOrange templates, or open a policy and save it as a template."
          action={<Button variant="outline" onClick={() => setTab('store')}>Browse miniOrange templates</Button>}
        />
      ) : shown.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">No templates match these filters.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((t) => (
            <TemplateCard
              key={t.id}
              t={t}
              onPreview={() => setPreviewing(t)}
              onUse={() => use(t)}
              onAdd={tab === 'store' ? () => { const id = add(t.id); if (id) setUndo({ id, name: t.name }) } : undefined}
              onDelete={tab === 'yours' ? () => setDeleting(t) : undefined}
            />
          ))}
        </div>
      )}

      <TemplatePreviewSheet template={previewing} onOpenChange={(o) => !o && setPreviewing(null)} onUse={use} />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Policies and profiles made from it keep their settings.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { if (deleting) remove(deleting.id); setDeleting(null) }}>
              Delete template
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {undo && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md bg-slate-900 py-2 pl-4 pr-2 text-sm text-white shadow-lg">
          Added “{undo.name}” to your templates
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => { remove(undo.id); setUndo(null) }}>
            Undo
          </Button>
        </div>
      )}
    </div>
  )
}
