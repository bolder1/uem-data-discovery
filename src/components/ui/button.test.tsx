import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { classesOf, withoutIdp } from '@/lib/classes.test-utils'

const variants = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'] as const
const sizes = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg'] as const
const cls = (variant: (typeof variants)[number], size: (typeof sizes)[number] = 'default') =>
  classesOf(<Button variant={variant} size={size} />, 'button')

describe('Button — Current look is pinned', () => {
  it.each(variants.flatMap((v) => sizes.map((s) => [v, s] as const)))('%s / %s', (v, s) => {
    expect(withoutIdp(cls(v, s))).toMatchSnapshot()
  })
})
