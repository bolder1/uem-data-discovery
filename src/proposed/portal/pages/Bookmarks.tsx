import { useState } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { BOOKMARK_ICONS, bookmarkIcon } from '@/proposed/portal/lib/icons'
import { Bookmark as BookmarkIcon, ExternalLink, Globe, GraduationCap, MoreHorizontal, Plus, Presentation, Users } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { hostOf, isValidUrl } from '@/proposed/portal/lib/format'
import type { Audience, Bookmark } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { LinksArt } from '@/proposed/portal/components/Illustrations'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetSection } from '@/proposed/portal/components/sheet'
import { AudienceTag, ChoiceTiles, EmptyState, Field, PageHeader, ProposedTag, type TileOption } from '@/proposed/portal/components/common'

type Draft = Omit<Bookmark, 'id'> & { id?: string }
const BLANK: Draft = { name: '', url: 'https://', description: '', group: 'School', icon: 'web' }

export function Bookmarks() {
  const { draft, updateDraft } = useStore()
  const [editing, setEditing] = useState<Draft | null>(null)
  const groups = Array.from(new Set(draft.bookmarks.map((b) => b.group)))

  const save = (b: Draft) =>
    updateDraft((d) => ({
      ...d,
      bookmarks: b.id ? d.bookmarks.map((x) => (x.id === b.id ? (b as Bookmark) : x)) : [...d.bookmarks, { ...b, id: crypto.randomUUID() }],
    }))
  const remove = (id: string) => updateDraft((d) => ({ ...d, bookmarks: d.bookmarks.filter((x) => x.id !== id) }))

  return (
    <>
      <PageHeader
        title="Bookmarks"
        description="Links users can open from the portal. Grouped by the heading you give each one."
        actions={<Button onClick={() => setEditing(BLANK)}><Plus /> Add bookmark</Button>}
      />
      {draft.bookmarks.length === 0 ? (
        <EmptyState icon={<BookmarkIcon className="size-5" />} art={<LinksArt />} title="No bookmarks" description="Add links to the timetable, library, homework or other school sites." action={<Button onClick={() => setEditing(BLANK)}><Plus /> Add bookmark</Button>} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Group</TableHead>
                <TableHead><span className="inline-flex items-center gap-1.5">Who sees it <ProposedTag note="Not in the brief: limit a bookmark to teachers or students." /></span></TableHead>
                <TableHead className="w-14 text-center"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {draft.bookmarks.map((b, i) => {
                const Icon = bookmarkIcon(b.icon)
                return (
                <motion.tr key={b.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="border-b transition-colors hover:bg-slate-50/60">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-sm"><Icon className="size-4" /></span>
                      <div>
                        <p className="font-medium text-slate-900">{b.name}</p>
                        {b.description && <p className="text-xs text-slate-500">{b.description}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <a href={b.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-blue-700 hover:underline">
                      {hostOf(b.url)} <ExternalLink className="size-3" />
                    </a>
                  </TableCell>
                  <TableCell className="text-slate-600">{b.group}</TableCell>
                  <TableCell><AudienceTag value={b.audience} /></TableCell>
                  <TableCell className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${b.name}`}><MoreHorizontal /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditing(b)}>Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => remove(b.id)}>Remove</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </motion.tr>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <BookmarkSheet editing={editing} groups={groups} onClose={() => setEditing(null)} onSave={save} />
    </>
  )
}

const AUDIENCE_TILES: TileOption<'all' | Audience>[] = [
  { value: 'all', label: 'Everyone', sub: 'Teachers and students', icon: Users },
  { value: 'teacher', label: 'Teachers', sub: 'Hidden from students', icon: Presentation },
  { value: 'student', label: 'Students', sub: 'Hidden from teachers', icon: GraduationCap },
]

/** Add or edit a bookmark in a right-side sheet. Keeps the last bookmark mounted so closing can slide out. */
function BookmarkSheet({ editing, groups, onClose, onSave }: { editing: Draft | null; groups: string[]; onClose: () => void; onSave: (b: Draft) => void }) {
  const [last, setLast] = useState<Draft | null>(editing)
  if (editing && editing !== last) setLast(editing)
  return (
    <Sheet open={!!editing} onOpenChange={(v) => !v && onClose()}>
      <SheetContent>{last && <BookmarkForm key={last.id ?? 'new'} initial={last} groups={groups} onClose={onClose} onSave={onSave} />}</SheetContent>
    </Sheet>
  )
}

function BookmarkForm({ initial, groups, onClose, onSave }: { initial: Draft; groups: string[]; onClose: () => void; onSave: (b: Draft) => void }) {
  const [b, setB] = useState(initial)
  const [tried, setTried] = useState(false)
  const nameErr = tried && !b.name.trim() ? 'Enter a name.' : ''
  const urlErr = tried && !isValidUrl(b.url) ? 'Enter a full web address starting with https://' : ''
  const Icon = bookmarkIcon(b.icon)
  const who = !b.audience?.length || b.audience.length > 1 ? 'all' : b.audience[0]

  const submit = () => {
    setTried(true)
    if (!b.name.trim() || !isValidUrl(b.url)) return
    onSave({ ...b, name: b.name.trim(), group: b.group.trim() || 'School' })
    onClose()
  }

  return (
    <>
      <SheetHeader icon={<BookmarkIcon />} title={initial.id ? 'Edit bookmark' : 'Add a bookmark'} description="A link to a school site or resource, shown in the portal’s Bookmarks." />
      <SheetBody>
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-slate-400">How it shows in the portal</p>
          <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-black/5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Icon className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className={cn('truncate text-sm font-medium', b.name.trim() ? 'text-slate-900' : 'text-slate-400')}>{b.name.trim() || 'Bookmark name'}</p>
              <p className="truncate text-xs text-slate-500">{b.description?.trim() || (isValidUrl(b.url) ? hostOf(b.url) : 'Short description')}</p>
            </div>
            <ExternalLink className="size-4 text-slate-300" />
          </div>
        </div>

        <SheetSection title="Link">
          <Field label="Name" error={nameErr}><Input value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} aria-invalid={!!nameErr} placeholder="e.g. Timetable" autoFocus /></Field>
          <Field label="Web address" error={urlErr}>
            <div className="relative">
              <Globe className="absolute left-2.5 top-2.5 size-4 text-slate-400" />
              <Input value={b.url} onChange={(e) => setB({ ...b, url: e.target.value })} aria-invalid={!!urlErr} className="pl-8" />
            </div>
          </Field>
          <Field label="Description" hint="Optional. Shown under the name."><Input value={b.description ?? ''} onChange={(e) => setB({ ...b, description: e.target.value })} /></Field>
        </SheetSection>

        <SheetSection title="Icon" aside={<ProposedTag note="Not in the brief: an icon per bookmark." />}>
          <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Bookmark icon">
            {Object.entries(BOOKMARK_ICONS).map(([k, { icon: I, label }]) => (
              <button key={k} type="button" role="radio" aria-checked={b.icon === k} title={label} onClick={() => setB({ ...b, icon: k })}
                className={cn('flex aspect-square items-center justify-center rounded-xl border transition-all', b.icon === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800')}>
                <I className="size-5" />
              </button>
            ))}
          </div>
        </SheetSection>

        <SheetSection title="Group" description="Bookmarks are grouped under these headings.">
          <Input value={b.group} onChange={(e) => setB({ ...b, group: e.target.value })} placeholder="Choose or type a new group" />
          {groups.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {groups.map((g) => (
                <button key={g} type="button" onClick={() => setB({ ...b, group: g })} className={cn('rounded-full border px-2.5 py-0.5 text-xs transition-colors', b.group === g ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>{g}</button>
              ))}
            </div>
          )}
        </SheetSection>

        <SheetSection title="Who sees it" aside={<ProposedTag />}>
          <ChoiceTiles label="Who sees it" options={AUDIENCE_TILES} value={[who]} onChange={(v) => setB({ ...b, audience: v[0] === 'all' ? undefined : [v[0] as Audience] })} />
        </SheetSection>
      </SheetBody>
      <SheetFooter>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={submit}>{initial.id ? 'Save changes' : 'Add bookmark'}</Button>
      </SheetFooter>
    </>
  )
}
