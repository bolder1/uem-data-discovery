// Saved dashboards, versioned. Anything unreadable falls back to the seeded Fleet overview.
import { isWidgetType } from './catalog'
import { LAYOUTS } from './layouts'
import { THEMES } from './themes'
import type { Column, Dashboard, Range, Row, ThemeId } from './model'

export const DASHBOARDS_KEY = 'uem.dashboards'
const VERSION = 1

export function seedDashboards(): Dashboard[] {
  return [{ id: 'fleet-overview', name: 'Fleet overview', rows: LAYOUTS[0].build(), theme: 'default', range: '7d' }]
}

const RANGES: Range[] = ['24h', '7d', '30d']
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'

function readColumn(v: unknown): Column | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.span !== 'number' || !Array.isArray(v.widgets)) return null
  const widgets = v.widgets
    .filter((w): w is { id: string; type: string } => isObj(w) && typeof w.id === 'string' && isWidgetType(w.type))
    .slice(0, 3)
    .map((w) => ({ id: w.id, type: w.type as Column['widgets'][number]['type'] }))
  return widgets.length ? { id: v.id, span: Math.max(1, Math.min(12, Math.round(v.span))), widgets } : null
}

function readRow(v: unknown): Row | null {
  if (!isObj(v) || typeof v.id !== 'string' || !Array.isArray(v.columns)) return null
  const columns = v.columns.map(readColumn).filter((c): c is Column => c !== null)
  return columns.length ? { id: v.id, columns } : null
}

function readDashboard(v: unknown): Dashboard | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.name !== 'string' || !Array.isArray(v.rows)) return null
  return {
    id: v.id,
    name: v.name,
    rows: v.rows.map(readRow).filter((r): r is Row => r !== null),
    theme: (Object.keys(THEMES) as ThemeId[]).includes(v.theme as ThemeId) ? (v.theme as ThemeId) : 'default',
    range: RANGES.includes(v.range as Range) ? (v.range as Range) : '7d',
  }
}

export function loadDashboards(raw: string | null): Dashboard[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (!isObj(parsed) || parsed.v !== VERSION || !Array.isArray(parsed.dashboards)) return seedDashboards()
    const ds = parsed.dashboards.map(readDashboard).filter((d): d is Dashboard => d !== null)
    return ds.length ? ds : seedDashboards()
  } catch {
    return seedDashboards()
  }
}

export const serializeDashboards = (ds: Dashboard[]) => JSON.stringify({ v: VERSION, dashboards: ds })
