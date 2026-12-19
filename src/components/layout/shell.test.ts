/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NAV_ACTIVE_CLASS, PAGE_CLASS, RAIL_BRAND_CLASS, RAIL_CLASS, TOPBAR_CLASS } from './shell-classes'
import { withoutIdp } from '@/lib/classes.test-utils'

const split = (s: string) => s.split(/\s+/).filter(Boolean)
const all = { RAIL_CLASS, RAIL_BRAND_CLASS, TOPBAR_CLASS, PAGE_CLASS, NAV_ACTIVE_CLASS }

describe('Shell — Current look is pinned', () => {
  it.each(Object.entries(all))('%s', (_, cls) => expect(withoutIdp(split(cls))).toMatchSnapshot())
})

describe('Shell — files use the shared class strings', () => {
  it.each(['Sidebar.tsx', 'Topbar.tsx', 'AppShell.tsx', 'ProposedNav.tsx'])('%s imports shell-classes', (f) => {
    expect(readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')).toContain("from './shell-classes'")
  })
})

const css = readFileSync(new URL('../../index.css', import.meta.url), 'utf8')
const blockOf = (sel: string) => { const s = css.indexOf(`${sel} {`); return css.slice(s, css.indexOf('}', s)) }

describe('Shell — IDP look', () => {
  it('rail width and top bar height come from tokens', () => {
    expect(split(RAIL_CLASS)).toContain('w-(--rail-w)')
    expect(split(RAIL_BRAND_CLASS)).toContain('h-(--topbar-h)')
    expect(split(TOPBAR_CLASS)).toContain('h-(--topbar-h)')
    expect(blockOf(':root')).toMatch(/--rail-w:\s*260px;/)
    expect(blockOf(':root')).toMatch(/--topbar-h:\s*4rem;/)
    expect(blockOf("[data-look='idp']")).toMatch(/--rail-w:\s*235px;/)
    expect(blockOf("[data-look='idp']")).toMatch(/--topbar-h:\s*52px;/)
  })
  it('pages get the IDP 32/32/56 padding', () => {
    for (const c of ['idp:px-8', 'idp:pt-8', 'idp:pb-14']) expect(split(PAGE_CLASS)).toContain(c)
  })
  it('the selected nav row has a blue left edge (inset, so the label does not shift)', () => {
    expect(split(NAV_ACTIVE_CLASS)).toContain('idp:shadow-[inset_3px_0_0_var(--color-primary)]')
    expect(split(NAV_ACTIVE_CLASS)).toContain('idp:rounded-l-none')
  })
})
