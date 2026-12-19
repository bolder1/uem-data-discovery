/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applySidebarTone, sidebarTones } from './sidebarTone'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')

const SIDEBAR_VARS = ['--sidebar', '--sidebar-foreground', '--sidebar-muted', '--sidebar-accent',
  '--sidebar-accent-foreground', '--sidebar-border', '--sidebar-hover', '--sidebar-strong']

function fakeRoot() {
  const attrs = new Map<string, string>()
  return { attrs, setAttribute: (k: string, v: string) => { attrs.set(k, v) }, removeAttribute: (k: string) => { attrs.delete(k) } }
}

describe('sidebar tone', () => {
  it('offers slate (today) first, then dark and light tones', () => {
    expect(sidebarTones[0]).toBe('slate')
    expect(sidebarTones).toEqual(['slate', 'navy', 'midnight', 'ink', 'white', 'mist'])
  })

  it('slate is the absence of the attribute', () => {
    const r = fakeRoot()
    applySidebarTone(r, 'navy')
    expect(r.attrs.get('data-sidebar')).toBe('navy')
    applySidebarTone(r, 'slate')
    expect(r.attrs.has('data-sidebar')).toBe(false)
  })

  it.each(sidebarTones.filter((t) => t !== 'slate'))('index.css sets every sidebar token for %s under the IDP look', (tone) => {
    const sel = `[data-look='idp'][data-sidebar='${tone}'] {`
    const start = css.indexOf(sel)
    expect(start).toBeGreaterThan(-1)
    const body = css.slice(start, css.indexOf('}', start))
    for (const v of SIDEBAR_VARS) expect(body).toMatch(new RegExp(`${v}\\s*:`))
  })

  it('the boot script applies the tone before first paint', () => {
    expect(html).toContain("localStorage.getItem('uem-sidebar')")
  })
})
