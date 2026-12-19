import { describe, expect, it } from 'vitest'
import { footerClasses } from './shell-classes'
import { withoutIdp } from '@/lib/classes.test-utils'

const split = (s: string) => s.split(/\s+/).filter(Boolean)
const CASES = { default: {}, wide: { wide: true }, compact: { compact: true }, 'wide compact': { wide: true, compact: true } }

describe('PageFooter — Current look is pinned', () => {
  it.each(Object.entries(CASES))('%s', (_, o) => {
    const c = footerClasses(o)
    expect({ outer: withoutIdp(split(c.outer)), inner: withoutIdp(split(c.inner)) }).toMatchSnapshot()
  })
})

describe('PageFooter — IDP look', () => {
  it('lifts the bar with a hairline and a soft upward shadow', () => {
    expect(split(footerClasses({}).outer)).toEqual(expect.arrayContaining(['idp:border-border-subtle', 'idp:shadow-[0_-4px_16px_rgb(0_0_0/0.06)]']))
  })
  it.each(Object.entries(CASES))('%s: 16px padding, page-aligned 32px sides, 148px buttons', (_, o) => {
    expect(split(footerClasses(o).inner)).toEqual(expect.arrayContaining(
      ['idp:h-auto', 'idp:py-4', 'idp:px-8', 'idp:gap-4', 'idp:[&_[data-slot=button]]:min-w-37']))
  })
})
