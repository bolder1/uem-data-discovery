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
