import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileUp, GraduationCap, Laptop, LayoutGrid, List, PackagePlus, Plus, Presentation, Search, Smartphone, Star, Tablet, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import type { Audience, CatalogApp, Platform } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetSection } from '@/proposed/portal/components/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChoiceTiles, EmptyState, Field, PageHeader, PlatformChips, ProposedTag, type TileOption } from '@/proposed/portal/components/common'
import { AppLogo } from '@/proposed/portal/components/AppLogo'
import { BulkImportDialog } from '@/proposed/portal/components/BulkImportDialog'
import { SearchArt } from '@/proposed/portal/components/Illustrations'
import { AppMenu, AudienceButton, AudienceDialog, FeatureStar, RemoveDialog } from './catalog-actions'

const ICONS = ['📦', '🧰', '📈', '🗂️', '✏️', '🛡️', '☁️', '🎧']
const TINTS = ['#2563EB', '#0F766E', '#7C3AED', '#DB2777', '#EA580C', '#334155']

export function Catalog() {
  const { draft, updateDraft } = useStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [bulk, setBulk] = useState(false)
  const [flash, setFlash] = useState('')
  const [audienceFor, setAudienceFor] = useState<CatalogApp | null>(null)
  const [removing, setRemoving] = useState<CatalogApp | null>(null)
  const toast = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 4500) }
  const [mode, setMode] = useState<'list' | 'grid'>('list')
  const [who, setWho] = useState<'all' | Audience>('all')
  const seenBy = (a: CatalogApp, x: Audience) => !a.audience?.length || a.audience.includes(x)
  const apps = draft.catalog.filter((a) => `${a.name} ${a.publisher} ${a.category}`.toLowerCase().includes(q.toLowerCase()) && (who === 'all' || seenBy(a, who)))
  const setAudience = (id: string, audience: Audience[] | undefined) => updateDraft((d) => ({ ...d, catalog: d.catalog.map((a) => (a.id === id ? { ...a, audience } : a)) }))

  const save = (app: CatalogApp) => updateDraft((d) => ({ ...d, catalog: [...d.catalog, app] }))
  const toggleFeatured = (id: string) => updateDraft((d) => ({ ...d, catalog: d.catalog.map((a) => (a.id === id ? { ...a, featured: !a.featured } : a)) }))
  const remove = (id: string) => updateDraft((d) => ({ ...d, catalog: d.catalog.filter((a) => a.id !== id) }))

  return (
    <>
      <PageHeader
        title="App Catalog"
        description="Apps users can install themselves from the portal. Featured apps appear under “Recommended for you”."
        actions={<div className="flex gap-2"><Button variant="outline" onClick={() => setBulk(true)}><FileUp /> Bulk upload</Button><Button onClick={() => setOpen(true)}><Plus /> Add app</Button></div>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps" className="pl-8" />
        </div>
        <Select value={who} onValueChange={(v) => setWho(v as 'all' | Audience)}>
          <SelectTrigger className="w-44" aria-label="Filter by who sees the app">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all"><Users /> All apps</SelectItem>
            <SelectItem value="teacher"><Presentation /> What teachers see</SelectItem>
            <SelectItem value="student"><GraduationCap /> What students see</SelectItem>
          </SelectContent>
        </Select>
        <p className="whitespace-nowrap text-sm text-slate-500 tabular-nums">
          {who === 'all' && !q ? `${draft.catalog.length} apps` : `${apps.length} of ${draft.catalog.length} apps`}
          {who !== 'all' && <> visible to {who === 'teacher' ? 'teachers' : 'students'}</>}
          <span className="text-slate-300"> · </span>{apps.filter((a) => a.featured).length} featured
        </p>
        <div className="ml-auto flex rounded-lg bg-slate-100 p-0.5">
          {([['list', List], ['grid', LayoutGrid]] as const).map(([k, I]) => (
            <button key={k} onClick={() => setMode(k)} aria-label={`${k} view`} aria-pressed={mode === k} className={cn('rounded-md p-1.5', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}><I className="size-4" /></button>
          ))}
        </div>
      </div>

      {apps.length === 0 ? (
        <EmptyState icon={<Search className="size-5" />} art={<SearchArt />} title="No apps found" description="Try a different search, or add the app to the catalog." />
      ) : mode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {apps.map((a, i) => (
              <motion.div key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: Math.min(i, 10) * 0.02 }} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-start gap-3">
                  <AppLogo name={a.name} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{a.name}</p>
                    <p className="truncate text-xs text-slate-500">{a.publisher}</p>
                  </div>
                  <div className="-mr-1.5 -mt-1 flex items-center">
                    <FeatureStar app={a} onClick={() => toggleFeatured(a.id)} />
                    <AppMenu app={a} onFeature={() => toggleFeatured(a.id)} onAudience={() => setAudienceFor(a)} onRemove={() => setRemoving(a)} />
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{a.description}</p>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <dt className="text-slate-400">Category</dt><dt className="text-slate-400">Version</dt>
                  <dd className="truncate text-slate-700">{a.category}</dd><dd className="tabular-nums text-slate-700">{a.version}</dd>
                </dl>
                <div className="mt-4"><PlatformChips platforms={a.platforms} /></div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">Who sees it</span>
                  <AudienceButton app={a} size="sm" onClick={() => setAudienceFor(a)} />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader className="bg-slate-50/70">
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-11 pl-5 text-xs font-medium uppercase tracking-wide text-slate-500">App</TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium uppercase tracking-wide text-slate-500">Category</TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium uppercase tracking-wide text-slate-500">Platforms</TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium uppercase tracking-wide text-slate-500"><span className="inline-flex items-center gap-1.5">Who sees it <ProposedTag note="Not in the brief: limit an app to teachers or students." /></span></TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium uppercase tracking-wide text-slate-500"><span className="inline-flex items-center gap-1.5">Featured <ProposedTag note="Not in the brief: featured apps show under “Recommended for you”." /></span></TableHead>
                <TableHead className="h-11 w-16 pr-5 text-center"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.map((a) => (
                <TableRow key={a.id} className="group">
                  <TableCell className="py-4 pl-5">
                    <div className="flex items-center gap-3.5">
                      <AppLogo name={a.name} size={40} />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{a.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{a.publisher} <span className="text-slate-300">·</span> <span className="tabular-nums">v{a.version}</span></p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-slate-600">{a.category}</TableCell>
                  <TableCell className="px-4 py-4 [&>div]:flex-nowrap"><PlatformChips platforms={a.platforms} /></TableCell>
                  <TableCell className="px-4 py-4"><AudienceButton app={a} onClick={() => setAudienceFor(a)} /></TableCell>
                  <TableCell className="px-4 py-4"><FeatureStar app={a} onClick={() => toggleFeatured(a.id)} /></TableCell>
                  <TableCell className="py-4 pr-5 text-center">
                    <AppMenu app={a} onFeature={() => toggleFeatured(a.id)} onAudience={() => setAudienceFor(a)} onRemove={() => setRemoving(a)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <AudienceDialog app={audienceFor} onClose={() => setAudienceFor(null)} onConfirm={(id, v) => { const name = draft.catalog.find((x) => x.id === id)?.name; setAudience(id, v); toast(`${name} is now visible to ${v ? (v[0] === 'teacher' ? 'teachers only' : 'students only') : 'everyone'}. Publish to apply.`) }} />
      <RemoveDialog app={removing} onClose={() => setRemoving(null)} onConfirm={(id) => { const name = draft.catalog.find((x) => x.id === id)?.name; remove(id); toast(`${name} removed from your draft. Publish to apply.`) }} />
      <AddAppSheet open={open} onOpenChange={setOpen} onSave={save} categories={Array.from(new Set(draft.catalog.map((a) => a.category))).sort()} />
      <BulkImportDialog open={bulk} onOpenChange={setBulk} existing={draft.catalog} onImport={(list) => { updateDraft((d) => ({ ...d, catalog: [...d.catalog, ...list] })); toast(`Added ${list.length} ${list.length === 1 ? 'app' : 'apps'} to your draft. Publish to send them to devices.`) }} />
      <AnimatePresence>
        {flash && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{flash}</motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

const PLATFORM_TILES: TileOption<Platform>[] = [
  { value: 'macOS', label: 'macOS', sub: 'Mac', icon: Laptop },
  { value: 'iPadOS', label: 'iPadOS', sub: 'iPad', icon: Tablet },
  { value: 'iOS', label: 'iOS', sub: 'iPhone', icon: Smartphone },
]
const AUDIENCE_TILES: TileOption<'all' | Audience>[] = [
  { value: 'all', label: 'Everyone', sub: 'Teachers and students', icon: Users },
  { value: 'teacher', label: 'Teachers', sub: 'Hidden from students', icon: Presentation },
  { value: 'student', label: 'Students', sub: 'Hidden from teachers', icon: GraduationCap },
]

/** Add one app by hand. A right-side sheet: sections, a live preview, and the action always in reach. */
function AddAppSheet({ open, onOpenChange, onSave, categories }: { open: boolean; onOpenChange: (v: boolean) => void; onSave: (a: CatalogApp) => void; categories: string[] }) {
  const blank = { name: '', publisher: '', category: '', version: '', description: '', platforms: ['macOS'] as Platform[], audience: 'all' as 'all' | Audience, featured: false }
  const [f, setF] = useState(blank)
  const [tried, setTried] = useState(false)
  const nameErr = tried && !f.name.trim() ? 'Enter the app name.' : ''
  const platErr = tried && f.platforms.length === 0 ? 'Pick at least one platform.' : ''

  const close = () => { onOpenChange(false); setTimeout(() => { setF(blank); setTried(false) }, 250) }
  const submit = () => {
    setTried(true)
    if (!f.name.trim() || f.platforms.length === 0) return
    const i = Math.floor(Math.random() * ICONS.length)
    onSave({
      id: crypto.randomUUID(),
      name: f.name.trim(),
      publisher: f.publisher.trim() || 'Unknown publisher',
      category: f.category.trim() || 'Other',
      version: f.version.trim() || '1.0',
      size: '—',
      description: f.description.trim() || 'Approved by the school.',
      icon: ICONS[i],
      tint: TINTS[i % TINTS.length],
      platforms: f.platforms,
      audience: f.audience === 'all' ? undefined : [f.audience],
      featured: f.featured || undefined,
    })
    close()
  }

  return (
    <Sheet open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <SheetContent>
        <SheetHeader icon={<PackagePlus />} title="Add an app" description="In the product, apps come from your App Store (VPP) and custom packages. Here you add one by hand." />
        <SheetBody>
          {/* Live preview of the catalog row */}
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-slate-400">How it shows in the portal</p>
            <div className="flex items-center gap-3">
              <AppLogo name={f.name.trim() || '?'} size={48} />
              <div className="min-w-0 flex-1">
                <p className={cn('truncate font-semibold', f.name.trim() ? 'text-slate-900' : 'text-slate-400')}>{f.name.trim() || 'App name'}</p>
                <p className="truncate text-xs text-slate-500">{f.publisher.trim() || 'Publisher'} · {f.category.trim() || 'Category'}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{f.description.trim() || 'Short description'}</p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">Install</span>
            </div>
          </div>

          <SheetSection title="Details">
            <Field label="App name" error={nameErr}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!nameErr} placeholder="e.g. Khan Academy" autoFocus /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Publisher"><Input value={f.publisher} onChange={(e) => setF({ ...f, publisher: e.target.value })} /></Field>
              <Field label="Version"><Input value={f.version} onChange={(e) => setF({ ...f, version: e.target.value })} placeholder="1.0" /></Field>
            </div>
            <Field label="Category">
              <Input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Choose or type a new one" />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {categories.map((c) => (
                  <button key={c} type="button" onClick={() => setF({ ...f, category: c })} className={cn('rounded-full border px-2.5 py-0.5 text-xs transition-colors', f.category === c ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>{c}</button>
                ))}
              </div>
            </Field>
            <Field label="Short description" hint={`${f.description.length}/120 · Shown under the name.`}><Textarea rows={2} maxLength={120} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          </SheetSection>

          <SheetSection title="Platforms" description="Where it can be installed.">
            <ChoiceTiles label="Platforms" multiple options={PLATFORM_TILES} value={f.platforms} onChange={(v) => setF({ ...f, platforms: v })} />
            {platErr && <p className="text-xs text-red-600">{platErr}</p>}
          </SheetSection>

          <SheetSection title="Who sees it" aside={<ProposedTag note="Not in the brief: limit an app to teachers or students." />}>
            <ChoiceTiles label="Who sees it" options={AUDIENCE_TILES} value={[f.audience]} onChange={(v) => setF({ ...f, audience: v[0] })} />
          </SheetSection>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5">
            <Star className={cn('mt-0.5 size-4 shrink-0', f.featured ? 'fill-amber-400 text-amber-400' : 'text-slate-400')} />
            <span className="flex-1">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-900">Feature it <ProposedTag /></span>
              <span className="block text-xs text-slate-500">Shows under “Recommended for you”.</span>
            </span>
            <Switch checked={f.featured} onCheckedChange={(v) => setF({ ...f, featured: v })} />
          </label>
        </SheetBody>
        <SheetFooter>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button onClick={submit}><Plus /> Add app</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
