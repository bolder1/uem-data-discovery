// IDP review, List view (change-list.tsx): one grey block per section, label → value rows.
// Used on a create flow's review step; the look only, not a publish flow.
import type { ReactNode } from 'react'

export interface ChangeSection {
  title: string
  rows: { label: string; value?: ReactNode }[]
}

const empty = (v: ReactNode) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

export function ChangeList({ sections }: { sections: ChangeSection[] }) {
  return (
    // One label column shared by every section (subgrid), so values line up down the whole list.
    <div className="grid grid-cols-[fit-content(320px)_1fr] gap-x-6 gap-y-5">
      {sections.map((s) => (
        <section key={s.title} className="col-span-2 grid grid-cols-subgrid gap-y-2">
          <h3 className="col-span-2 text-sm font-semibold text-foreground">{s.title}</h3>
          <dl className="col-span-2 grid grid-cols-subgrid gap-y-2 rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
            {s.rows.map((r) => [
              <dt key={`${r.label}-l`} className="text-muted-foreground">{r.label}</dt>,
              <dd key={`${r.label}-v`} className="min-w-0 break-words text-foreground">
                {empty(r.value) ? <span className="text-muted-foreground">None</span> : r.value}
              </dd>,
            ])}
          </dl>
        </section>
      ))}
    </div>
  )
}
