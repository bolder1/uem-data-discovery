import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { ProductShowcase } from './ProductShowcase'

const html = () => renderToStaticMarkup(<ProductShowcase />)

describe('Product showcase — Current look is pinned', () => {
  it('first slide', () => expect(currentMarkup(html())).toMatchSnapshot())
})

describe('Product showcase — IDP look', () => {
  it('draws the mock window as an IDP table', () => {
    const h = html()
    expect(h).toMatch(/<div class="[^"]*idp:rounded-xl[^"]*"><div class="[^"]*border-b/)
    expect(h).toMatch(/<thead><tr class="[^"]*idp:h-head idp:bg-muted idp:text-\[13px\]/)
    const rows = h.match(/<tbody>.*<\/tbody>/)?.[0].match(/<tr [^>]*>/g) ?? []
    expect(rows).toHaveLength(7)
    for (const r of rows) expect(r).toContain('idp:h-row idp:border-border-subtle idp:text-[13px]')
  })
  it('keeps the status as dot and label', () => {
    expect(html()).toMatch(/<span class="size-1\.5 shrink-0 rounded-full bg-brand"><\/span>Compliant/)
  })
})
