import { renderToStaticMarkup } from 'react-dom/server'
import { ShieldAlert } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { SummaryCard } from './SummaryCard'

const html = (hint?: string) =>
  renderToStaticMarkup(<SummaryCard label="Open incidents" value={12} icon={ShieldAlert} hint={hint} />)

describe('SummaryCard — Current look is pinned', () => {
  it('without hint', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('with hint', () => expect(currentMarkup(html('3 new today'))).toMatchSnapshot())
})

describe('SummaryCard — IDP look (stat tile)', () => {
  const h = html('3 new today')
  const tag = (marker: string) =>
    [...h.matchAll(/class="([^"]*)"/g)].map((m) => m[1].split(' ')).find((c) => c.includes(marker)) ?? []
  it('is a flat white tile with 12px corners', () =>
    expect(tag('p-5')).toEqual(expect.arrayContaining(['idp:rounded-xl', 'idp:shadow-none', 'idp:border-border', 'idp:gap-0'])))
  it('has a 14px tertiary label', () =>
    expect(tag('font-medium')).toEqual(expect.arrayContaining(['text-sm', 'idp:font-normal', 'idp:text-text-tertiary'])))
  it('has a 28px number with tabular digits', () =>
    expect(tag('text-2xl')).toEqual(expect.arrayContaining(['idp:text-[28px]', 'idp:leading-tight', 'idp:tabular-nums'])))
  it('has a 13px tertiary hint', () =>
    expect(tag('text-xs')).toEqual(expect.arrayContaining(['idp:text-[13px]', 'idp:text-text-tertiary'])))
  it('drops the icon square', () => expect(tag('size-10')).toContain('idp:hidden'))
})
