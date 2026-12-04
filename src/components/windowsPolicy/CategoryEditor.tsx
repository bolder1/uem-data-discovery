// One category's settings. Several sections form an accordion: one open at a
// time, numbered so it's clear more follow, with a heads-up whenever a change
// here adds or removes settings in another section. Hidden (show-when)
// settings are not drawn, but their values stay in `values` so switching back
// restores them.
import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, Check, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { sectionIcon, type CategoryDef, type CategorySettings, type SectionDef, type Value } from '@/data/windowsPolicySchema'
import { isVisible, linkedSections, visibleCounts } from '@/lib/windowsPolicy'
import { cn } from '@/lib/utils'
import { SettingRow, type SettingContext } from './SettingRow'

interface Notice {
  from: string
  changes: { id: string; delta: number }[]
}

export function CategoryEditor({
  category,
  values,
  onChange,
  errors = {},
  context,
}: {
  category: CategoryDef
  values: CategorySettings
  onChange: (next: CategorySettings) => void
  errors?: Record<string, string>
  context?: SettingContext
}) {
  const sections = category.sections
  const collapsible = sections.length > 1
  const hasError = (s: SectionDef) => s.settings.some((d) => errors[d.id])
  const setIn = (s: SectionDef) => s.settings.filter((d) => values[d.id] !== undefined).length
  const title = (id: string) => sections.find((s) => s.id === id)?.title ?? id

  const [openId, setOpenId] = useState<string | null>(() => (sections.find(hasError) ?? sections[0]).id)
  // Sections that gained settings from a change elsewhere, until they're opened.
  const [fresh, setFresh] = useState<Record<string, number>>({})
  const [notice, setNotice] = useState<Notice | null>(null)

  const open = (id: string | null) => {
    setOpenId(id)
    if (id) setFresh(({ [id]: _seen, ...rest }) => rest)
  }

  // When validation flags a section that's folded, open it so the error is seen.
  const errorKey = Object.keys(errors).sort().join()
  useEffect(() => {
    const current = sections.find((s) => s.id === openId)
    if (current && hasError(current)) return
    const bad = sections.find(hasError)
    if (bad) open(bad.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorKey])

  const set = (id: string, v: Value | undefined) => {
    const next = { ...values }
    if (v === undefined) delete next[id]
    else next[id] = v
    if (collapsible) {
      const from = sections.find((s) => s.settings.some((d) => d.id === id))!.id
      const before = visibleCounts(category, values)
      const after = visibleCounts(category, next)
      const changes = sections
        .filter((s) => s.id !== from && after[s.id] !== before[s.id])
        .map((s) => ({ id: s.id, delta: after[s.id] - before[s.id] }))
      if (changes.length) {
        setNotice({ from, changes })
        setFresh((f) => {
          const out = { ...f }
          for (const c of changes) {
            const n = (out[c.id] ?? 0) + c.delta
            if (n > 0) out[c.id] = n
            else delete out[c.id]
          }
          return out
        })
      }
    }
    onChange(next)
  }

  const cardFor = (s: SectionDef, i: number) => (
    <SectionCard
      key={s.id}
      id={`section-${category.id}-${s.id}`}
      category={category}
      section={s}
      values={values}
      errors={errors}
      context={context}
      onSet={set}
      collapsible={collapsible}
      index={i}
      total={sections.length}
      open={!collapsible || openId === s.id}
      onToggle={() => open(openId === s.id ? null : s.id)}
      configuredCount={setIn(s)}
      bad={hasError(s)}
      freshCount={fresh[s.id] ?? 0}
      links={linkedSections(category, s.id)}
      notice={notice?.from === s.id ? notice : null}
      onDismissNotice={() => setNotice(null)}
      titleOf={title}
      onOpen={open}
      next={sections[i + 1]}
    />
  )

  if (!collapsible) return cardFor(sections[0], 0)

  const done = sections.filter((s) => setIn(s) > 0).length
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground tabular-nums">
        {sections.length} sections · {done} with settings · open one at a time
      </p>
      <Card className="gap-0 divide-y overflow-hidden p-0">{sections.map(cardFor)}</Card>
    </div>
  )
}

function SectionCard({
  id,
  category,
  section,
  values,
  errors,
  context,
  onSet,
  collapsible,
  index,
  total,
  open,
  onToggle,
  configuredCount,
  bad,
  freshCount,
  links,
  notice,
  onDismissNotice,
  titleOf,
  onOpen,
  next,
}: {
  id: string
  category: CategoryDef
  section: SectionDef
  values: CategorySettings
  errors: Record<string, string>
  context?: SettingContext
  onSet: (id: string, v: Value | undefined) => void
  collapsible: boolean
  index: number
  total: number
  open: boolean
  onToggle: () => void
  configuredCount: number
  bad: boolean
  freshCount: number
  links: string[]
  notice: Notice | null
  onDismissNotice: () => void
  titleOf: (id: string) => string
  onOpen: (id: string) => void
  next?: SectionDef
}) {
  const visible = section.settings.filter((s) => isVisible(category, s, values))
  const main = visible.filter((s) => !s.advanced)
  const advanced = visible.filter((s) => s.advanced)
  // Open Advanced by default when something in it is already set or has an error.
  const [advOpen, setAdvOpen] = useState(() => advanced.some((s) => values[s.id] !== undefined))
  // An error inside Advanced always shows, even if the admin collapsed it.
  const expanded = advOpen || advanced.some((s) => errors[s.id])

  const row = (s: (typeof visible)[number]) => (
    <SettingRow
      key={s.id}
      setting={s}
      value={values[s.id]}
      error={errors[s.id]}
      context={context}
      onChange={(v) => onSet(s.id, v)}
    />
  )

  const settingsBlock = (
    <>
      {main.length === 0 && advanced.length === 0 && (
        <p className="py-3 text-sm text-muted-foreground">Nothing to set here with your current choices.</p>
      )}
      <div className="divide-y">{main.map(row)}</div>
      {advanced.length > 0 && (
        <div className="mt-1 border-t pt-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setAdvOpen((o) => !o)}
            className="flex items-center gap-1.5 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
            Advanced ({advanced.length})
          </button>
          {expanded && <div className="divide-y">{advanced.map(row)}</div>}
        </div>
      )}
    </>
  )

  // A category with one section: the page already names it and frames it.
  if (!collapsible) {
    return (
      <div id={id} className="scroll-mt-4">
        {section.description && <p className="text-xs text-muted-foreground">{section.description}</p>}
        {settingsBlock}
      </div>
    )
  }

  const Icon = sectionIcon(category, section)
  const describe = (c: { id: string; delta: number }) =>
    c.delta > 0
      ? `${c.delta} ${c.delta === 1 ? 'setting' : 'settings'} added to ${titleOf(c.id)}`
      : `${-c.delta} ${c.delta === -1 ? 'setting' : 'settings'} in ${titleOf(c.id)} no longer ${c.delta === -1 ? 'applies' : 'apply'}`

  return (
    <section id={id} className={cn('scroll-mt-4', open && 'bg-secondary/20')}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={onToggle}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/50"
        >
          <span
            className={cn(
              'relative flex size-8 shrink-0 items-center justify-center rounded-lg border',
              configuredCount > 0 ? 'bg-card text-foreground' : 'bg-secondary/60 text-muted-foreground',
            )}
            aria-hidden="true"
          >
            <Icon className="size-4" />
            {configuredCount > 0 && (
              <span className="absolute -right-1 -bottom-1 flex size-3.5 items-center justify-center rounded-full bg-foreground text-background ring-2 ring-card">
                <Check className="size-2.5" />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground">{section.title}</span>
            {!open && section.description && (
              <span className="block truncate text-xs text-muted-foreground">{section.description}</span>
            )}
          </span>
          {bad ? (
            <span className="shrink-0 text-xs font-medium text-destructive">Needs a fix</span>
          ) : freshCount > 0 ? (
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-foreground">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
              {freshCount} new {freshCount === 1 ? 'setting' : 'settings'}
            </span>
          ) : (
            configuredCount > 0 && (
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{configuredCount} set</span>
            )
          )}
          <span className="sr-only">
            Section {index + 1} of {total}
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
        </button>
      </h3>

      {open && (
        <div id={`${id}-body`} className="px-4 pb-4 pl-[3.75rem]">
          {section.description && <p className="-mt-1 text-xs text-muted-foreground">{section.description}</p>}
          {settingsBlock}

          {notice && (
            <div role="status" className="mt-3 flex items-start gap-2.5 rounded-lg border bg-card px-3 py-2.5 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 space-y-1">
                {notice.changes.map((c) => (
                  <p key={c.id}>
                    {describe(c)}.{' '}
                    {c.delta > 0 && (
                      <button type="button" className="font-medium underline-offset-2 hover:underline" onClick={() => onOpen(c.id)}>
                        Review {titleOf(c.id)}
                      </button>
                    )}
                  </p>
                ))}
              </div>
              <button type="button" onClick={onDismissNotice} className="text-xs text-muted-foreground hover:text-foreground">
                Dismiss
              </button>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <p className="text-xs text-muted-foreground">
              {links.length > 0 ? (
                <>
                  Choices here also change{' '}
                  {links.map((l, i) => (
                    <span key={l}>
                      {i > 0 && ', '}
                      <button type="button" className="font-medium text-foreground underline-offset-2 hover:underline" onClick={() => onOpen(l)}>
                        {titleOf(l)}
                      </button>
                    </span>
                  ))}
                </>
              ) : (
                <span className="tabular-nums">
                  Section {index + 1} of {total}
                </span>
              )}
            </p>
            {next && (
              <Button variant="ghost" size="sm" onClick={() => onOpen(next.id)}>
                Next: {next.title}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
