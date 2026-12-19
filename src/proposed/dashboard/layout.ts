// Pure edits to a dashboard's grid. Each returns a new Dashboard; the input is never changed.
// A row is twelve twelfths wide; a column takes some of them and stacks up to three widgets.
import { widgetDef, type WidgetType } from './catalog'
import { MAX_STACK, ROW_SPAN, uid, type Column, type Dashboard, type Row, type WidgetInstance } from './model'

export const rowSpan = (row: Row) => row.columns.reduce((n, c) => n + c.span, 0)

const clone = (d: Dashboard): Dashboard => structuredClone(d)

/** The tightest limits for a column: every widget in it has to fit. */
function columnLimits(c: Column): { min: number; max: number } {
  const defs = c.widgets.map((w) => widgetDef(w.type))
  return {
    min: Math.max(1, ...defs.map((d) => d.minSpan)),
    max: Math.min(ROW_SPAN, ...defs.map((d) => d.maxSpan)),
  }
}

/** Empty columns and rows go; nothing is left as a hole. */
function tidy(d: Dashboard): Dashboard {
  d.rows = d.rows
    .map((r) => ({ ...r, columns: r.columns.filter((c) => c.widgets.length > 0) }))
    .filter((r) => r.columns.length > 0)
  return d
}

function locate(d: Dashboard, widgetId: string) {
  for (let ri = 0; ri < d.rows.length; ri++) {
    const row = d.rows[ri]
    for (let ci = 0; ci < row.columns.length; ci++) {
      const wi = row.columns[ci].widgets.findIndex((w) => w.id === widgetId)
      if (wi >= 0) return { ri, ci, wi }
    }
  }
  return null
}

const newColumn = (w: WidgetInstance, span: number): Column => ({ id: uid('c'), span, widgets: [w] })

/** A span for a widget in a row: its default, cut to the room left, or null if it can't fit. */
function fitSpan(type: WidgetType, row: Row): number | null {
  const def = widgetDef(type)
  const room = ROW_SPAN - rowSpan(row)
  if (room < def.minSpan) return null
  return Math.min(def.defaultSpan, room)
}

export function addWidget(dash: Dashboard, type: WidgetType): Dashboard {
  const d = clone(dash)
  const w: WidgetInstance = { id: uid('w'), type }
  for (const row of d.rows) {
    const span = fitSpan(type, row)
    if (span !== null) {
      row.columns.push(newColumn(w, span))
      return d
    }
  }
  d.rows.push({ id: uid('r'), columns: [newColumn(w, widgetDef(type).defaultSpan)] })
  return d
}

export function removeWidget(dash: Dashboard, widgetId: string): Dashboard {
  const d = clone(dash)
  const at = locate(d, widgetId)
  if (!at) return dash
  d.rows[at.ri].columns[at.ci].widgets.splice(at.wi, 1)
  return tidy(d)
}

/** Takes a widget out, leaving the grid tidy. Returns the widget and the grid without it. */
/**
 * Takes a widget out. `colGone` / `rowGone` give the index of the column or row that emptied and
 * was removed, so a drop slot counted before the drag can be shifted past the gap.
 */
function lift(
  dash: Dashboard,
  widgetId: string,
): { d: Dashboard; w: WidgetInstance; rowId: string; colGone: number | null; rowGone: number | null } | null {
  const d = clone(dash)
  const at = locate(d, widgetId)
  if (!at) return null
  const row = d.rows[at.ri]
  const [w] = row.columns[at.ci].widgets.splice(at.wi, 1)
  const colGone = row.columns[at.ci].widgets.length === 0 ? at.ci : null
  const rowGone = colGone !== null && row.columns.length === 1 ? at.ri : null
  return { d: tidy(d), w, rowId: row.id, colGone, rowGone }
}

/** Puts a widget into a row as its own column at `index`, or in a new row there if it can't fit. */
function placeInRow(d: Dashboard, w: WidgetInstance, rowIndex: number, index: number, insertRowIfFull: boolean): boolean {
  const row = d.rows[rowIndex]
  const span = row ? fitSpan(w.type, row) : null
  if (row && span !== null) {
    row.columns.splice(Math.max(0, Math.min(index, row.columns.length)), 0, newColumn(w, span))
    return true
  }
  if (!insertRowIfFull) return false
  d.rows.splice(Math.max(0, rowIndex), 0, { id: uid('r'), columns: [newColumn(w, widgetDef(w.type).defaultSpan)] })
  return true
}

export function moveWidget(dash: Dashboard, widgetId: string, dir: 'left' | 'right' | 'up' | 'down'): Dashboard {
  const at = locate(dash, widgetId)
  if (!at) return dash

  if (dir === 'left' || dir === 'right') {
    const to = at.ci + (dir === 'left' ? -1 : 1)
    const cols = dash.rows[at.ri].columns
    if (to < 0 || to >= cols.length) return dash
    const d = clone(dash)
    const row = d.rows[at.ri].columns
    ;[row[at.ci], row[to]] = [row[to], row[at.ci]]
    return d
  }

  const target = at.ri + (dir === 'up' ? -1 : 1)
  if (target < 0) return dash
  const lonely = dash.rows[at.ri].columns.length === 1 && dash.rows[at.ri].columns[0].widgets.length === 1
  if (target >= dash.rows.length && lonely) return dash // already alone on the last row

  const lifted = lift(dash, widgetId)
  if (!lifted) return dash
  const { d, w, rowId } = lifted
  // Where the source row was may have shifted if it emptied out.
  const sourceStill = d.rows.findIndex((r) => r.id === rowId)
  let rowIndex: number
  if (dir === 'up') rowIndex = sourceStill >= 0 ? sourceStill - 1 : at.ri - 1
  else rowIndex = sourceStill >= 0 ? sourceStill + 1 : at.ri
  if (rowIndex >= d.rows.length) {
    d.rows.push({ id: uid('r'), columns: [newColumn(w, widgetDef(w.type).defaultSpan)] })
    return d
  }
  const index = Math.min(at.ci, d.rows[rowIndex].columns.length)
  // No room above or below: the widget gets a row of its own on that side.
  if (!placeInRow(d, w, rowIndex, index, false)) placeInRow(d, w, dir === 'up' ? rowIndex + 1 : rowIndex, 0, true)
  return d
}

export type DropTarget = { columnId: string } | { rowId: string; index: number } | { newRowAt: number }

/** Where a dragged widget lands: stacked in a column, as a new column in a row, or in a row of its own. */
export function dropWidget(dash: Dashboard, widgetId: string, target: DropTarget): Dashboard {
  if ('columnId' in target) {
    const col = dash.rows.flatMap((r) => r.columns).find((c) => c.id === target.columnId)
    if (!col || col.widgets.some((w) => w.id === widgetId) || col.widgets.length >= MAX_STACK) return dash
    const lifted = lift(dash, widgetId)
    if (!lifted) return dash
    const into = lifted.d.rows.flatMap((r) => r.columns).find((c) => c.id === target.columnId)
    if (!into) return dash
    into.widgets.push(lifted.w)
    const { min, max } = columnLimits(into)
    into.span = Math.max(min, Math.min(max, into.span))
    return lifted.d
  }
  const lifted = lift(dash, widgetId)
  if (!lifted) return dash
  const { d, w, colGone, rowGone } = lifted
  // Slots are counted before the drag: one past the removed column or row moves back by one.
  if ('newRowAt' in target) {
    const at = rowGone !== null && rowGone < target.newRowAt ? target.newRowAt - 1 : target.newRowAt
    d.rows.splice(Math.max(0, Math.min(at, d.rows.length)), 0, { id: uid('r'), columns: [newColumn(w, widgetDef(w.type).defaultSpan)] })
    return d
  }
  const ri = d.rows.findIndex((r) => r.id === target.rowId)
  const sameRow = lifted.rowId === target.rowId
  const index = sameRow && colGone !== null && colGone < target.index ? target.index - 1 : target.index
  if (ri < 0 || !placeInRow(d, w, ri, index, false)) return dash
  return d
}

export function resizeColumn(dash: Dashboard, columnId: string, span: number): Dashboard {
  const d = clone(dash)
  for (const row of d.rows) {
    const c = row.columns.find((x) => x.id === columnId)
    if (!c) continue
    const { min, max } = columnLimits(c)
    const room = ROW_SPAN - (rowSpan(row) - c.span)
    c.span = Math.max(min, Math.min(max, room, Math.round(span)))
    return d
  }
  return dash
}
