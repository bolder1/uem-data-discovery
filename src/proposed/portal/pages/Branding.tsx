import { useRef, useState } from 'react'
import { ImageUp, Trash2 } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { cn } from '@/lib/utils'
import type { Branding as BrandingT } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, MacOnlyTag, PageHeader, ProposedTag } from '@/proposed/portal/components/common'
import { PreviewPanel } from '@/proposed/portal/preview/PreviewPanel'
import { BrandMark, DEFAULT_BRANDING, resolveBranding } from '@/proposed/portal/preview/MacPortal'

const ACCENTS = ['#2563EB', '#0F766E', '#7C3AED', '#DB2777', '#EA580C', '#0F172A']
const MAX_LOGO_BYTES = 1_000_000

export function Branding() {
  const { draft, updateDraft } = useStore()
  const b = draft.branding
  const fileRef = useRef<HTMLInputElement>(null)
  const [logoError, setLogoError] = useState('')

  const set = (patch: Partial<BrandingT>) => updateDraft((d) => ({ ...d, branding: { ...d.branding, ...patch } }))

  const onFile = (f?: File) => {
    setLogoError('')
    if (!f) return
    if (!/^image\/(png|svg\+xml|jpeg)$/.test(f.type)) return setLogoError('Use a PNG, SVG or JPG file.')
    if (f.size > MAX_LOGO_BYTES) return setLogoError('Keep the logo under 1 MB.')
    const reader = new FileReader()
    reader.onload = () => set({ logo: reader.result as string })
    reader.readAsDataURL(f)
  }

  return (
    <>
      <PageHeader
        title="Branding"
        description="Make the portal look like your school’s, so teachers and students know they’re in the official app. Leave a field blank to use the default."
        actions={<Button variant="outline" onClick={() => set({ ...DEFAULT_BRANDING, heading: '', subheading: '', portalName: '' })}>Reset to default</Button>}
      />
      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-4">
          {/* Core identity: what users recognise the school by */}
          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">School identity</h2>
              <p className="text-xs text-slate-500">The logo and name users recognise. Set these first.</p>
            </div>
            <Field label="Logo" hint="PNG, SVG or JPG, up to 1 MB. Square works best." error={logoError}>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()} className="group relative flex size-16 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200 transition hover:ring-blue-400" aria-label="Upload logo">
                  <BrandMark branding={resolveBranding(b)} size={40} />
                  <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-slate-900/50 text-white opacity-0 transition-opacity group-hover:opacity-100"><ImageUp className="size-5" /></span>
                </button>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}><ImageUp /> {b.logo ? 'Replace' : 'Upload'}</Button>
                  {b.logo && <Button variant="ghost" size="sm" onClick={() => set({ logo: null })}><Trash2 /> Remove</Button>}
                </div>
                <input ref={fileRef} type="file" accept="image/png,image/svg+xml,image/jpeg" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              </div>
            </Field>
            <Field label="Portal name" aside={<MacOnlyTag />} hint="Shown in the Mac window title, Dock and menu bar. iPad and iPhone keep the standard app name.">
              <Input value={b.portalName} maxLength={32} onChange={(e) => set({ portalName: e.target.value })} placeholder={DEFAULT_BRANDING.portalName} />
            </Field>
          </section>

          {/* Secondary: welcome text and colour */}
          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Welcome text and colour</h2>
              <p className="text-xs text-slate-500">Optional. Blank fields use the default.</p>
            </div>
            <Field label="Heading" hint={`${b.heading.length}/48 · Default: “${DEFAULT_BRANDING.heading}”`}>
              <Input value={b.heading} maxLength={48} onChange={(e) => set({ heading: e.target.value })} placeholder={DEFAULT_BRANDING.heading} />
            </Field>
            <Field label="Subheading" hint={`${b.subheading.length}/90 characters`}>
              <Input value={b.subheading} maxLength={90} onChange={(e) => set({ subheading: e.target.value })} placeholder={DEFAULT_BRANDING.subheading} />
            </Field>
            <Field label="Accent colour" aside={<ProposedTag note="Not in the brief: lets a school match its colours. Default blue is used if we don’t ship it." />} hint="Used for buttons, icons and the header.">
              <div className="flex flex-wrap items-center gap-2">
                {ACCENTS.map((c) => (
                  <button
                    key={c}
                    onClick={() => set({ accent: c })}
                    aria-label={`Accent ${c}`}
                    aria-pressed={b.accent === c}
                    className={cn('size-7 rounded-full ring-offset-2 transition-transform hover:scale-110', b.accent === c && 'ring-2 ring-slate-900')}
                    style={{ background: c }}
                  />
                ))}
                <label className="relative ml-1 size-7 overflow-hidden rounded-full ring-1 ring-slate-300" title="Custom colour">
                  <input type="color" value={b.accent} onChange={(e) => set({ accent: e.target.value.toUpperCase() })} className="absolute -inset-2 size-12" />
                </label>
                <span className="ml-1 font-mono text-xs text-slate-500">{b.accent}</span>
              </div>
            </Field>
          </section>
        </div>
        <PreviewPanel view="catalog" />
      </div>
    </>
  )
}
