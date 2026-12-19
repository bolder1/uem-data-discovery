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
