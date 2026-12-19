/**
 * Colour rule for the portal: gray carries the structure, the brand colour marks only what
 * matters (where you are, what's live, what needs you, unread). Sections no longer get their
 * own hues, so every section reads the same calm gray.
 */
export const NEUTRAL = '#475569'

export const SECTION_TONE = {
  home: NEUTRAL,
  catalog: NEUTRAL,
  requests: NEUTRAL,
  notifications: NEUTRAL,
  chat: NEUTRAL,
  files: NEUTRAL,
  bookmarks: NEUTRAL,
  cast: NEUTRAL,
  device: NEUTRAL,
  more: NEUTRAL,
} as const

/** A light wash of a colour, for icon squares. */
export const soft = (c: string, pct = 12) => `color-mix(in oklab, ${c} ${pct}%, white)`
