import { AnimatePresence, motion } from 'motion/react'
import { Bell, Bookmark, Cast, Folder, GraduationCap, LayoutGrid, MessageSquarePlus, MessagesSquare, Presentation, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTION_META, useStore } from '@/proposed/portal/lib/store'
import { AUDIENCES, type Audience, type SectionKey } from '@/proposed/portal/lib/types'
import { Switch } from '@/components/ui/switch'
import { PageHeader, ProposedTag } from '@/proposed/portal/components/common'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PreviewPanel } from '@/proposed/portal/preview/PreviewPanel'

const ICONS = { catalog: LayoutGrid, requests: MessageSquarePlus, bookmarks: Bookmark, notifications: Bell, chat: MessagesSquare, files: Folder, cast: Cast }
const ROLE = { teacher: { label: 'Teachers' }, student: { label: 'Students' } }

export function Sections() {
  const { draft, updateDraft } = useStore()
  const keys = Object.keys(SECTION_META) as SectionKey[]
  const visibleTo = (a: Audience) => keys.filter((k) => draft.sections[k][a]).length

  const setBoth = (k: SectionKey, teacher: boolean, student: boolean) =>
    updateDraft((d) => ({ ...d, sections: { ...d.sections, [k]: { teacher, student } } }))

  return (
    <>
      <PageHeader title="Sections" description="Choose which parts of the portal people can open." />
      <div className="grid gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* Sections: the brief's on/off per section, with an optional per-role limit underneath. */}
          <section>
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Sections</h2>
            <p className="mb-3 text-xs text-slate-500">Turn a section off and it disappears from the portal on every device.</p>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              {keys.map((k) => {
                const Icon = ICONS[k]
                const s = draft.sections[k]
                const on = s.teacher || s.student
                const who: 'all' | Audience = s.teacher && s.student ? 'all' : s.teacher ? 'teacher' : 'student'
                return (
                  <div key={k} className="px-4 py-4">
                    <div className="flex items-start gap-3">
                      <Icon className={cn('mt-0.5 size-[18px] shrink-0 transition-colors', on ? 'text-slate-800' : 'text-slate-300')} />
                      <div className="min-w-0 flex-1">
                        <p className={cn('text-sm font-medium transition-colors', on ? 'text-slate-900' : 'text-slate-400')}>{SECTION_META[k].label}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{SECTION_META[k].description}</p>
                      </div>
                      <Switch checked={on} onCheckedChange={(v) => setBoth(k, v, v)} aria-label={`Show ${SECTION_META[k].label}`} />
                    </div>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="ml-[30px] mt-2 flex items-center gap-2 text-xs text-slate-500">
                            Open to
                            <Select value={who} onValueChange={(v) => setBoth(k, v !== 'student', v !== 'teacher')}>
                              <SelectTrigger size="sm" className="h-7 w-auto gap-1.5 border-slate-200 px-2 text-xs text-slate-800 shadow-none"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all"><Users /> Everyone</SelectItem>
                                <SelectItem value="teacher"><Presentation /> Teachers only</SelectItem>
                                <SelectItem value="student"><GraduationCap /> Students only</SelectItem>
                              </SelectContent>
                            </Select>
                            <ProposedTag note="The brief has one on/off per section. Limiting it to teachers or students is our addition." />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
            {AUDIENCES.some((a) => visibleTo(a) === 0) && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
                {AUDIENCES.filter((a) => visibleTo(a) === 0).map((a) => ROLE[a].label).join(' and ')} will see an empty portal that says the school hasn’t turned anything on yet.
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500">You can also limit single apps, bookmarks and request-form questions to teachers or students on their own pages.</p>
          </section>

        </div>
        <PreviewPanel />
      </div>
    </>
  )
}

