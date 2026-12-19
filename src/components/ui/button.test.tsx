import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { classesOf, idpOnly, withoutIdp } from '@/lib/classes.test-utils'
import { IDP_FOCUS } from './look'

const variants = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'] as const
const sizes = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg'] as const
const cls = (variant: (typeof variants)[number], size: (typeof sizes)[number] = 'default') =>
  classesOf(<Button variant={variant} size={size} />, 'button')

describe('Button — Current look is pinned', () => {
  it.each(variants.flatMap((v) => sizes.map((s) => [v, s] as const)))('%s / %s', (v, s) => {
    expect(withoutIdp(cls(v, s))).toMatchSnapshot()
  })
})

describe('Button — IDP look', () => {
  const has = (c: string[], ...want: string[]) => want.forEach((w) => expect(c).toContain(w))

  it('draws secondary (outline) as white with a grey hover and no shadow', () => {
    has(cls('outline'), 'idp:shadow-none', 'idp:hover:bg-muted', 'idp:hover:border-border-strong', 'idp:active:bg-accent')
  })
  it('darkens the main button on hover and press', () => {
    has(cls('default'), 'idp:hover:bg-brand-hover', 'idp:active:bg-brand-active')
  })
  it('draws danger as a red outline', () => {
    has(cls('destructive'), 'idp:bg-transparent', 'idp:text-danger-700', 'idp:border', 'idp:border-danger-500', 'idp:hover:bg-danger-50')
  })
  it('gives ghost a muted label that darkens on a grey hover (via tokens, so a caller colour wins)', () => {
    has(cls('ghost'), 'text-(--ghost-fg)', 'hover:bg-accent', 'hover:text-(--ghost-hover-fg)')
  })
  it.each(variants)('%s fades to 45 percent when disabled and shows the halo on focus', (v) => {
    has(cls(v), 'idp:disabled:opacity-45', ...IDP_FOCUS.split(' '))
  })
  it('sets small buttons in 13px', () => {
    has(cls('default', 'sm'), 'idp:text-[13px]')
  })
  it('leaves heights and corners to the Phase 1 tokens', () => {
    for (const v of variants)
      for (const s of sizes)
        for (const c of idpOnly(cls(v, s))) expect(c).not.toMatch(/^idp:(h-|size-|px-|rounded)/)
  })
})
