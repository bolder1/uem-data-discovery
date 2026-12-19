import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, FileUp, MinusCircle, Sparkles, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CATALOG_COLUMNS, SAMPLE_ROWS, parseCsv, rowsToApps, templateCsv, type ImportRow } from '@/proposed/portal/lib/csv'
import type { CatalogApp } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader } from '@/proposed/portal/components/sheet'
import { AppLogo } from './AppLogo'
import { ProposedTag } from './common'

const MAX_BYTES = 500_000

/** Add many catalog apps at once from a CSV, with a downloadable template and built-in sample data. */
export function BulkImportDialog({ open, onOpenChange, existing, onImport }: { open: boolean; onOpenChange: (v: boolean) => void; existing: CatalogApp[]; onImport: (apps: CatalogApp[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const [source, setSource] = useState('')
  const [error, setError] = useState('')
  const [drag, setDrag] = useState(false)

  const reset = () => { setRows(null); setSource(''); setError('') }
  const close = (v: boolean) => { onOpenChange(v); if (!v) setTimeout(reset, 200) }

  const load = (text: string, from: string) => {
    const res = rowsToApps(parseCsv(text), existing)
    if (res.headerError) { setError(res.headerError); setRows(null); return }
    if (res.rows.length === 0) { setError('The file has column names but no apps under them.'); setRows(null); return }
    setError('')
    setSource(from)
    setRows(res.rows)
  }

  const onFile = (f?: File) => {
    if (!f) return
    if (!/\.csv$/i.test(f.name)) return setError('Choose a .csv file. In Excel or Sheets use File › Download › CSV.')
    if (f.size > MAX_BYTES) return setError('Keep the file under 500 KB (about 2,000 apps).')
    f.text().then((t) => load(t, f.name))
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([templateCsv()], { type: 'text/csv' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'catalog-template.csv' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const ready = rows?.filter((r) => r.status === 'ready') ?? []
  const dupes = rows?.filter((r) => r.status === 'duplicate').length ?? 0
  const errors = rows?.filter((r) => r.status === 'error').length ?? 0

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent width={640}>
        <SheetHeader icon={<FileUp />} title="Add apps in bulk" aside={<ProposedTag note="Not in the brief: import many apps from a spreadsheet." />} description="Upload a CSV with one app per row. Rows that already exist are skipped, and nothing is added until you confirm." />
        <SheetBody>

        <AnimatePresence mode="wait" initial={false}>
          {!rows ? (
            <motion.div key="pick" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-4">
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]) }}
                onClick={() => fileRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
                className={cn('flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors', drag ? 'border-slate-900 bg-slate-50' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50')}
              >
                <motion.span animate={drag ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }} className="mb-2 flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><Upload className="size-5" /></motion.span>
                <p className="font-medium text-slate-900">Drop a CSV here, or click to choose</p>
                <p className="mt-0.5 text-xs text-slate-500">Up to 500 KB. Columns: {CATALOG_COLUMNS.join(', ')}</p>
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
              </div>
              {error && <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200"><AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                <button onClick={download} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-slate-300 hover:bg-slate-50">
                  <FileSpreadsheet className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                  <span>
                    <span className="flex items-center gap-1 text-sm font-medium text-slate-900">Download template <Download className="size-3.5 text-slate-400" /></span>
                    <span className="block text-xs text-slate-500">A CSV with the right columns and {SAMPLE_ROWS.length} example rows to edit.</span>
                  </span>
                </button>
                <button onClick={() => load(templateCsv(), 'Sample data')} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-slate-300 hover:bg-slate-50">
                  <Sparkles className="mt-0.5 size-5 shrink-0 text-violet-600" />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">Use sample data</span>
                    <span className="block text-xs text-slate-500">Try the import with {SAMPLE_ROWS.length} popular school apps.</span>
                  </span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="review" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-slate-900">{source}</span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="size-4" /> {ready.length} ready</span>
                {dupes > 0 && <span className="inline-flex items-center gap-1 text-slate-500"><MinusCircle className="size-4" /> {dupes} skipped</span>}
                {errors > 0 && <span className="inline-flex items-center gap-1 text-red-700"><AlertCircle className="size-4" /> {errors} with errors</span>}
                <button onClick={reset} className="ml-auto text-sm font-medium text-slate-700 underline-offset-2 hover:underline">Choose another file</button>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                    <tr><th className="px-3 py-2 text-left font-medium">Row</th><th className="px-3 py-2 text-left font-medium">App</th><th className="px-3 py-2 text-left font-medium">Result</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r, i) => (
                      <motion.tr key={r.line} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.025 }} className={cn(r.status === 'error' && 'bg-red-50/50', r.status === 'duplicate' && 'text-slate-400')}>
                        <td className="px-3 py-2 tabular-nums text-slate-400">{r.line}</td>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-2">
                            <AppLogo name={r.name} size={24} />
                            <span className={cn('font-medium', r.status === 'ready' ? 'text-slate-900' : '')}>{r.name}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {r.status === 'ready' ? (
                            <span className="text-xs text-slate-500">{r.app!.platforms.join(', ')}{r.app!.audience ? ` · ${r.app!.audience[0]}s only` : ''}{r.app!.featured ? ' · featured' : ''}</span>
                          ) : (
                            <span className={cn('text-xs', r.status === 'error' ? 'text-red-700' : 'text-slate-500')}>{r.message}</span>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {errors > 0 && <p className="text-xs text-slate-500">Rows with errors won’t be added. Fix them in the file and upload it again, or add the rest now.</p>}
            </motion.div>
          )}
        </AnimatePresence>

        </SheetBody>
        <SheetFooter>
          <Button variant="ghost" onClick={() => close(false)}>Cancel</Button>
          <Button disabled={!ready.length} onClick={() => { onImport(ready.map((r) => r.app!)); close(false) }}>
            {ready.length ? `Add ${ready.length} ${ready.length === 1 ? 'app' : 'apps'}` : 'Add apps'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
