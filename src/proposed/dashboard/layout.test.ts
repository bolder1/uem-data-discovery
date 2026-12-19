import { describe, expect, it } from 'vitest'
import { CATALOG, isWidgetType, widgetDef } from './catalog'
import { LAYOUTS } from './layouts'
import { addWidget, dropWidget, moveWidget, removeWidget, resizeColumn, rowSpan } from './layout'
import type { Dashboard } from './model'

const dash = (rows: Dashboard['rows']): Dashboard => ({ id: 'd', name: 'Test', rows, theme: 'default', range: '7d' })
const col = (id: string, span: number, ...types: Dashboard['rows'][number]['columns'][number]['widgets'][number]['type'][]) => ({
  id,
  span,
  widgets: types.map((type, i) => ({ id: `${id}-w${i}`, type })),
})

describe('catalog', () => {
  it('has one definition per type with sane spans', () => {
    for (const d of CATALOG) {
      expect(d.minSpan).toBeLessThanOrEqual(d.defaultSpan)
      expect(d.defaultSpan).toBeLessThanOrEqual(d.maxSpan)
      expect(d.maxSpan).toBeLessThanOrEqual(12)
    }
    expect(new Set(CATALOG.map((d) => d.type)).size).toBe(CATALOG.length)
  })
})

describe('addWidget', () => {
  it('fills a row that has room', () => {
    const d = addWidget(dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate')] }]), 'os-currency')
    expect(d.rows).toHaveLength(1)
    expect(d.rows[0].columns).toHaveLength(2)
    expect(d.rows[0].columns[1].span).toBe(widgetDef('os-currency').defaultSpan)
  })
  it('starts a new row when the rows are full', () => {
    const d = addWidget(dash([{ id: 'r1', columns: [col('c1', 12, 'enrollment-trend')] }]), 'os-currency')
    expect(d.rows).toHaveLength(2)
    expect(rowSpan(d.rows[0])).toBe(12)
  })
  it('does not change the dashboard it was given', () => {
    const before = dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate')] }])
    const copy = JSON.stringify(before)
    addWidget(before, 'os-currency')
    expect(JSON.stringify(before)).toBe(copy)
  })
})

describe('removeWidget', () => {
  it('drops a column left empty', () => {
    const d = removeWidget(dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate'), col('c2', 4, 'os-currency')] }]), 'c1-w0')
    expect(d.rows[0].columns.map((c) => c.id)).toEqual(['c2'])
  })
  it('drops a row left empty', () => {
    const d = removeWidget(
      dash([
        { id: 'r1', columns: [col('c1', 4, 'compliance-rate')] },
        { id: 'r2', columns: [col('c2', 4, 'os-currency')] },
      ]),
      'c1-w0',
    )
    expect(d.rows.map((r) => r.id)).toEqual(['r2'])
  })
  it('keeps the column when another widget is stacked in it', () => {
    const d = removeWidget(dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate', 'pending-updates')] }]), 'c1-w0')
    expect(d.rows[0].columns[0].widgets.map((w) => w.type)).toEqual(['pending-updates'])
  })
})

describe('moveWidget', () => {
  const start = () =>
    dash([
      { id: 'r1', columns: [col('c1', 4, 'compliance-rate'), col('c2', 4, 'os-currency')] },
      { id: 'r2', columns: [col('c3', 6, 'enrollment-trend')] },
    ])
  it('right swaps with the next column', () => {
    const d = moveWidget(start(), 'c1-w0', 'right')
    expect(d.rows[0].columns.map((c) => c.widgets[0].type)).toEqual(['os-currency', 'compliance-rate'])
  })
  it('right at the end of a row changes nothing', () => {
    const before = start()
    expect(moveWidget(before, 'c2-w0', 'right')).toEqual(before)
  })
  it('down moves the widget into the row below', () => {
    const d = moveWidget(start(), 'c1-w0', 'down')
    expect(d.rows[0].columns.map((c) => c.widgets[0].type)).toEqual(['os-currency'])
    expect(d.rows[1].columns.flatMap((c) => c.widgets.map((w) => w.type))).toContain('compliance-rate')
  })
  it('up from the top row changes nothing', () => {
    const before = start()
    expect(moveWidget(before, 'c1-w0', 'up')).toEqual(before)
  })
})

describe('resizeColumn', () => {
  it('clamps to the widget limits', () => {
    const d = dash([{ id: 'r1', columns: [col('c1', 3, 'compliance-rate')] }])
    expect(resizeColumn(d, 'c1', 1).rows[0].columns[0].span).toBe(widgetDef('compliance-rate').minSpan)
    expect(resizeColumn(d, 'c1', 12).rows[0].columns[0].span).toBe(widgetDef('compliance-rate').maxSpan)
  })
  it('never lets a row pass twelve', () => {
    const d = dash([{ id: 'r1', columns: [col('c1', 6, 'enrollment-trend'), col('c2', 6, 'admin-activity')] }])
    const out = resizeColumn(d, 'c1', 10)
    expect(rowSpan(out.rows[0])).toBeLessThanOrEqual(12)
    expect(out.rows[0].columns[0].span).toBe(6)
  })
})

describe('dropWidget reorders within a row', () => {
  const abc = () =>
    dash([{ id: 'r1', columns: [col('a', 3, 'compliance-rate'), col('b', 3, 'os-currency'), col('c', 3, 'pending-updates')] }])
  const order = (d: Dashboard) => d.rows[0].columns.map((c) => c.widgets[0].type)
  it('lands between the two neighbours it was dropped between', () => {
    // Slot 2 sits between B and C, counted before the drag.
    expect(order(dropWidget(abc(), 'a-w0', { rowId: 'r1', index: 2 }))).toEqual(['os-currency', 'compliance-rate', 'pending-updates'])
  })
  it('stays put when dropped on its own edge', () => {
    expect(order(dropWidget(abc(), 'a-w0', { rowId: 'r1', index: 1 }))).toEqual(['compliance-rate', 'os-currency', 'pending-updates'])
  })
  it('lands in a new row at the slot it was dropped on when its own row empties above', () => {
    const d = dash([
      { id: 'r1', columns: [col('a', 4, 'compliance-rate')] },
      { id: 'r2', columns: [col('b', 4, 'os-currency')] },
      { id: 'r3', columns: [col('c', 4, 'pending-updates')] },
    ])
    // Slot 2 sits between r2 and r3, counted before the drag.
    const out = dropWidget(d, 'a-w0', { newRowAt: 2 })
    expect(out.rows.map((r) => r.columns[0].widgets[0].type)).toEqual(['os-currency', 'compliance-rate', 'pending-updates'])
  })
})

describe('dropWidget', () => {
  it('refuses a column that already holds three', () => {
    const d = dash([
      { id: 'r1', columns: [col('c1', 4, 'compliance-rate', 'pending-updates', 'exposed-items')] },
      { id: 'r2', columns: [col('c2', 4, 'os-currency')] },
    ])
    expect(dropWidget(d, 'c2-w0', { columnId: 'c1' })).toEqual(d)
  })
  it('moves a widget into another column', () => {
    const d = dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate'), col('c2', 4, 'os-currency')] }])
    const out = dropWidget(d, 'c2-w0', { columnId: 'c1' })
    expect(out.rows[0].columns).toHaveLength(1)
    expect(out.rows[0].columns[0].widgets.map((w) => w.type)).toEqual(['compliance-rate', 'os-currency'])
  })
  it('makes a new column at a position in a row', () => {
    const d = dash([{ id: 'r1', columns: [col('c1', 4, 'compliance-rate')] }, { id: 'r2', columns: [col('c2', 4, 'os-currency')] }])
    const out = dropWidget(d, 'c2-w0', { rowId: 'r1', index: 0 })
    expect(out.rows).toHaveLength(1)
    expect(out.rows[0].columns.map((c) => c.widgets[0].type)).toEqual(['os-currency', 'compliance-rate'])
  })
})

describe('layouts', () => {
  it('every layout fits its rows and uses known widgets', () => {
    for (const l of LAYOUTS) {
      for (const row of l.build()) {
        expect(rowSpan(row)).toBeLessThanOrEqual(12)
        for (const c of row.columns) for (const w of c.widgets) expect(isWidgetType(w.type)).toBe(true)
      }
    }
  })
})
