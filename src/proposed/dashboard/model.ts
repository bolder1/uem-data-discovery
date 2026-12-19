import type { WidgetType } from './catalog'

export type ThemeId = 'default' | 'slate' | 'contrast' | 'soft'
export type Range = '24h' | '7d' | '30d'

export interface WidgetInstance {
  id: string
  type: WidgetType
}

/** A column is a share of its row (in twelfths) holding up to three widgets stacked. */
export interface Column {
  id: string
  span: number
  widgets: WidgetInstance[]
}

export interface Row {
  id: string
  columns: Column[]
}

export interface Dashboard {
  id: string
  name: string
  rows: Row[]
  theme: ThemeId
  range: Range
}

export const MAX_STACK = 3
export const ROW_SPAN = 12

let seq = 0
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`
