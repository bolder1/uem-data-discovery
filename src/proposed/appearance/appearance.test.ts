import { describe, expect, it } from 'vitest'
import {
  ACCENTS,
  DEFAULT_APPEARANCE as D,
  appearanceAttrs,
  applyAppearance,
  clearAppearance,
  formatDate,
  loadAppearance,
  type AppliedRoot,
} from './appearance'
import css from './appearance.css?raw'

/** Just enough of an element for apply/clear: classList, dataset, style properties. */
function fakeRoot(): AppliedRoot & { props: Map<string, string>; classes: Set<string> } {
  const classes = new Set<string>()
  const props = new Map<string, string>()
  return {
    classes,
    props,
    classList: { add: (...c: string[]) => c.forEach((x) => classes.add(x)), remove: (...c: string[]) => c.forEach((x) => classes.delete(x)) },
    dataset: {} as Record<string, string | undefined>,
    style: { setProperty: (k: string, v: string) => void props.set(k, v), removeProperty: (k: string) => (props.delete(k), '') },
  }
}

describe('loadAppearance', () => {
  it('gives the defaults with nothing stored', () => {
    expect(loadAppearance(null)).toEqual(D)
  })
  it('gives the defaults for unreadable JSON', () => {
    expect(loadAppearance('{bad')).toEqual(D)
  })
  it('drops invalid fields and keeps valid ones', () => {
    const a = loadAppearance('{"accent":"orange","textSize":99,"density":"compact"}')
    expect(a.accent).toBe(D.accent)
    expect(a.textSize).toBe(D.textSize)
    expect(a.density).toBe('compact')
  })
})

describe('appearanceAttrs', () => {
  it('adds the dark class in dark mode', () => {
    expect(appearanceAttrs({ ...D, mode: 'dark' }, false).className).toContain('dark')
  })
  it('follows the system in system mode', () => {
    expect(appearanceAttrs({ ...D, mode: 'system' }, true).className).toContain('dark')
    expect(appearanceAttrs({ ...D, mode: 'system' }, false).className).not.toContain('dark')
  })
  it('sets brand and primary together and never a status colour', () => {
    const { vars } = appearanceAttrs({ ...D, accent: 'teal' }, false)
    expect(vars['--brand']).toBe(ACCENTS.teal.hsl)
    expect(vars['--primary']).toBe(ACCENTS.teal.hsl)
    expect(vars['--success']).toBeUndefined()
    expect(vars['--danger']).toBeUndefined()
  })
  it('offers no accent in a status hue', () => {
    expect(Object.keys(ACCENTS)).not.toContain('orange')
    expect(Object.keys(ACCENTS)).not.toContain('red')
    expect(Object.keys(ACCENTS)).not.toContain('amber')
  })
  it('marks compact density', () => {
    expect(appearanceAttrs({ ...D, density: 'compact' }, false).data.density).toBe('compact')
  })
})

describe('apply and clear', () => {
  it('leaves nothing behind after clear', () => {
    const root = fakeRoot()
    applyAppearance(root, { ...D, mode: 'dark', density: 'compact', accent: 'violet', underlineLinks: true }, false)
    expect(root.classes.has('dark')).toBe(true)
    expect(root.props.get('--brand')).toBe(ACCENTS.violet.hsl)
    clearAppearance(root)
    expect(root.classes.size).toBe(0)
    expect(Object.values(root.dataset).filter(Boolean)).toEqual([])
    expect(root.props.size).toBe(0)
  })
})

describe('formatDate', () => {
  const d = new Date('2026-12-19T10:00:00Z')
  it('follows the chosen format', () => {
    expect(formatDate(d, { ...D, dateFormat: 'yyyy-MM-dd', timeZone: 'UTC' })).toBe('2026-12-19')
    expect(formatDate(d, { ...D, dateFormat: 'd MMM yyyy', timeZone: 'UTC' })).toBe('19 Dec 2026')
    expect(formatDate(d, { ...D, dateFormat: 'MM/dd/yyyy', timeZone: 'UTC' })).toBe('12/19/2026')
  })
})

describe('dark stylesheet', () => {
  it('is read as text, so the checks below are not run against an empty string', () => {
    expect(css).toContain('html[data-appearance].dark')
  })
  it('keeps white text white, so labels on red, blue and green fills stay readable', () => {
    expect(css).not.toMatch(/--color-white\s*:/)
  })
  it('still turns white surfaces dark', () => {
    expect(css).toMatch(/:where\(html\[data-appearance\]\.dark\) \.bg-white\s*\{[^}]*background-color:\s*hsl\(var\(--card\)\)/)
  })
})

