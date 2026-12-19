/// <reference types="node" />
// Reads the file from disk: vitest blanks CSS imports, even with ?raw.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

/** The body of the first `selector { … }` block (no nested braces inside these blocks). */
function block(selector: string): string {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return ''
  const open = css.indexOf('{', start)
  return css.slice(open + 1, css.indexOf('}', open))
}
const declared = (body: string) => new Set([...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))

/** Tailwind's own palette variables: the IDP block may neutralise these without a :root twin. */
const TAILWIND_PALETTE = /^--color-(violet|teal|cyan|fuchsia|rose|orange)-\d+$/

describe('index.css look tokens', () => {
  it('has an IDP block', () => {
    expect(block("[data-look='idp']")).not.toBe('')
  })

  it('every IDP override names a token that :root defines (typo guard)', () => {
    const root = declared(block(':root'))
    const missing = [...declared(block("[data-look='idp']"))].filter((v) => !root.has(v) && !TAILWIND_PALETTE.test(v))
    expect(missing).toEqual([])
  })

  it('routes the font through a runtime variable', () => {
    expect(declared(block(':root')).has('--look-font')).toBe(true)
    expect(block('@theme inline')).toMatch(/--font-sans:\s*var\(--look-font\)/)
  })

  it('gives the rail its own hover and strong-text tokens in both looks', () => {
    for (const v of ['--sidebar-hover', '--sidebar-strong']) {
      expect(declared(block(':root')).has(v)).toBe(true)
      expect(declared(block("[data-look='idp']")).has(v)).toBe(true)
    }
  })

  it('gives the IDP look its 4/6/8/12 radii through --radius: 8px', () => {
    expect(block("[data-look='idp']")).toMatch(/--radius:\s*8px/)
  })

  it('defines the idp variant on the look attribute', () => {
    expect(css).toContain("@custom-variant idp (&:is([data-look='idp'] *));")
  })

  it('maps the focus halo to a colour utility', () => {
    expect(css).toMatch(/--color-focus-halo:\s*var\(--focus-halo\)/)
  })
})

describe('text-secondary token', () => {
  it('exists in both looks and maps to a Tailwind colour (finished step labels, Note body use it)', () => {
    expect(css).toMatch(/--color-text-secondary:\s*var\(--text-secondary\)/)
    expect(css.match(/--text-secondary:\s*[^;]+;/g)?.length).toBe(2)
    expect(css).toMatch(/--text-secondary:\s*#495057;/)
  })
})
