import { useState } from 'react'
import { AlignLeft, Calendar, CheckSquare, ChevronDown, Plus, Type, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/proposed/portal/lib/store'
import type { FieldType, FormField } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { AudiencePicker, AudienceTag, Field, PageHeader, ProposedTag } from '@/proposed/portal/components/common'
import { PreviewPanel } from '@/proposed/portal/preview/PreviewPanel'

const TYPES: Record<FieldType, { label: string; icon: typeof Type }> = {
  text: { label: 'Short text', icon: Type },
  textarea: { label: 'Long text', icon: AlignLeft },
  select: { label: 'Dropdown', icon: ChevronDown },
  checkbox: { label: 'Checkbox', icon: CheckSquare },
  date: { label: 'Date', icon: Calendar },
}

export function RequestForm() {
  const { draft, updateDraft } = useStore()
  const form = draft.form
  const [selected, setSelected] = useState<string | null>(form.fields[0]?.id ?? null)

  const setForm = (patch: Partial<typeof form>) => updateDraft((d) => ({ ...d, form: { ...d.form, ...patch } }))
  const setField = (id: string, patch: Partial<FormField>) => setForm({ fields: form.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) })
  return (
    <>
      <PageHeader
        title="Request form"
        description="The form teachers and students fill in when they ask for an app. For now it asks two things: which app, picked from your app library, and why they need it."
      />
      <div className="grid gap-6 xl:grid-cols-[440px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <Field label="Form title"><Input value={form.name} onChange={(e) => setForm({ name: e.target.value })} /></Field>
            <Field label="Intro text" hint="Shown above the questions."><Textarea rows={2} value={form.description} onChange={(e) => setForm({ description: e.target.value })} /></Field>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">Questions <span className="font-normal text-slate-500">({form.fields.length})</span></p>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400" title="Custom questions come in a later release">
                <Plus className="size-3.5" /> Add question <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">Coming later</span>
              </span>
            </div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
              <ChevronDown className="size-4" /> <span className="flex-1">App <span className="text-slate-400">· picked from the app library</span></span> <span className="text-xs">Always required</span>
            </div>
            <ul>
              {form.fields.map((f) => {
                const I = TYPES[f.type].icon
                const open = selected === f.id
                return (
                  <li key={f.id} className={cn('border-b border-slate-100 last:border-0', open && 'bg-blue-50/40')}>
                    <div className="flex items-center gap-2 px-4 py-2.5">
                      <button onClick={() => setSelected(open ? null : f.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <I className="size-4 shrink-0 text-slate-500" />
                        <span className="truncate text-sm text-slate-800">{f.label}</span>
                        {f.audience?.length === 1 && <AudienceTag value={f.audience} />}
                        {f.required && <span className="shrink-0 rounded bg-red-50 px-1.5 text-[11px] font-medium text-red-700">Required</span>}
                      </button>
                    </div>
                    {open && (
                      <div className="space-y-3 px-4 pb-4 animate-in fade-in slide-in-from-top-1 duration-150">
                        <Field label="Question"><Input value={f.label} onChange={(e) => setField(f.id, { label: e.target.value })} /></Field>
                        {f.type !== 'checkbox' && (
                          <Field label="Help text" hint="Optional. Shown under the field."><Input value={f.helpText ?? ''} onChange={(e) => setField(f.id, { helpText: e.target.value })} /></Field>
                        )}
                        {f.type === 'select' && <OptionsEditor options={f.options ?? []} onChange={(options) => setField(f.id, { options })} />}
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm text-slate-700">Ask <ProposedTag note="Not in the brief: ask a question only of teachers or only of students." /></span>
                          <AudiencePicker value={f.audience} onChange={(a) => setField(f.id, { audience: a })} />
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
        <PreviewPanel view="requests" startInForm config={{ ...draft, layout: 'sidebar' }} title="Live preview: try sending it empty" />
      </div>
    </>
  )
}

function OptionsEditor({ options, onChange }: { options: string[]; onChange: (o: string[]) => void }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (v && !options.includes(v)) onChange([...options, v])
    setDraft('')
  }
  return (
    <Field label="Choices">
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <span key={o} className="inline-flex items-center gap-1 rounded-md bg-slate-100 py-0.5 pl-2 pr-1 text-xs text-slate-700">
            {o}
            <button onClick={() => onChange(options.filter((x) => x !== o))} aria-label={`Remove ${o}`} className="rounded p-0.5 hover:bg-slate-200"><X className="size-3" /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} placeholder="Add a choice and press Enter" />
        <Button variant="outline" onClick={add}>Add</Button>
      </div>
    </Field>
  )
}
