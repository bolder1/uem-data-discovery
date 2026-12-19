import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Stepper } from './Stepper'

const STEPS = [{ key: 'a', label: 'What it does' }, { key: 'b', label: 'Settings' }, { key: 'c', label: 'Assign' }, { key: 'd', label: 'Review' }]
const html = (scrollable = false) => renderToStaticMarkup(<Stepper steps={STEPS} current={1} onStepClick={() => {}} scrollable={scrollable} />)
/** The markup the Current look sees: idp: classes removed. */
const current = (h: string) => h.replace(/ ?idp:[^\s"]+/g, '').replace(/class=" /g, 'class="')
/** Classes of the n-th element matching a marker class. */
const nth = (h: string, marker: string, n: number) =>
  [...h.matchAll(/class="([^"]*)"/g)].map((m) => m[1].split(' ')).filter((c) => c.includes(marker))[n] ?? []

describe('Stepper — Current look is pinned', () => {
  it('fit to width', () => expect(current(html())).toMatchSnapshot())
  it('scrollable', () => expect(current(html(true))).toMatchSnapshot())
})

describe('Stepper — IDP look', () => {
  const h = html()
  const disc = (n: number) => nth(h, 'rounded-full', n)
  const label = (n: number) => nth(h, 'leading-tight', n)
  it('uses small 24px discs without the halo', () => {
    for (const c of ['idp:size-6', 'idp:text-[13px]', 'idp:ring-0']) expect(disc(1)).toContain(c)
  })
  it('greys finished and upcoming discs; only the current one is blue', () => {
    for (const c of ['idp:bg-gray-400', 'idp:border-transparent', 'idp:text-white']) {
      expect(disc(0)).toContain(c)
      expect(disc(2)).toContain(c)
    }
    expect(disc(1)).toEqual(expect.arrayContaining(['idp:bg-primary', 'idp:text-primary-foreground', 'idp:border-transparent']))
    expect(h).toMatch(/lucide-check[^"]*idp:size-3/)
  })
  it('keeps connectors a plain hairline, even after a step is done', () => {
    expect(nth(h, 'h-px', 0)).toContain('idp:bg-border')
  })
  it('weights the labels: current dark, done secondary, upcoming muted', () => {
    expect(label(1)).toEqual(expect.arrayContaining(['idp:text-foreground', 'idp:font-medium']))
    expect(label(0)).toContain('idp:text-text-secondary')
    expect(label(2)).toEqual(expect.arrayContaining(['idp:text-muted-foreground', 'idp:font-normal']))
  })
})
