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
