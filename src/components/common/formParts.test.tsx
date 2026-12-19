import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Callout, ChangeList, FilterTabs, Note } from '@/components/common'

const classesOf = (h: string, tag: string) => (h.match(new RegExp(`<${tag}[^>]*class="([^"]*)"`))?.[1] ?? '').split(' ')

describe('Note', () => {
  it('is a white bordered card marked as a note, with a blue heading and an info icon', () => {
    const h = renderToStaticMarkup(<Note title="Overlaps with 2 policies">Body text</Note>)
    expect(h).toContain('role="note"')
    expect(classesOf(h, 'div')).toEqual(expect.arrayContaining(['rounded-lg', 'border', 'bg-card', 'px-4', 'py-3', 'text-sm', 'text-text-secondary']))
    expect(classesOf(h, 'h3')).toEqual(expect.arrayContaining(['font-semibold', 'text-primary']))
    expect(h).toContain('lucide-info')
    expect(h).toContain('Body text')
  })
  it('takes another heading level and an action', () => {
    const h = renderToStaticMarkup(<Note title="T" as="h2" action={<button>Review</button>}>B</Note>)
    expect(h).toContain('<h2')
    expect(h).toContain('>Review</button>')
  })
})

describe('Callout', () => {
  const tones = {
    info: ['bg-primary/5', 'lucide-info'],
    notice: ['bg-warning-50', 'text-warning-900', 'lucide-triangle-alert'],
    negative: ['bg-danger-50', 'text-danger-900', 'lucide-octagon-alert'],
    positive: ['bg-success-50', 'text-success-900', 'lucide-circle-check'],
    neutral: ['bg-muted', 'lucide-info'],
  } as const
  it.each(Object.entries(tones))('%s tone has its tint and icon', (tone, expected) => {
    const h = renderToStaticMarkup(<Callout tone={tone as keyof typeof tones}>Text</Callout>)
    for (const e of expected) expect(h).toContain(e)
    expect(h).not.toMatch(/class="[^"]*\bborder\b/)
  })
  it('shows an optional title as a strong line', () => {
    expect(renderToStaticMarkup(<Callout tone="notice" title="This blocks transfers">Text</Callout>)).toMatch(/<strong[^>]*>This blocks transfers<\/strong>/)
  })
})

describe('ChangeList', () => {
  const h = renderToStaticMarkup(
    <ChangeList sections={[
      { title: 'What it does', rows: [{ label: 'Type', value: 'Device control' }] },
      { title: 'Assign', rows: [{ label: 'Assigned to', value: 'Finance laptops, Engineering Macs' }, { label: 'Excluded', value: '' }] },
    ]} />,
  )
  it('shows each section heading, in order, over a grey block', () => {
    expect(h.indexOf('What it does')).toBeLessThan(h.indexOf('Assign<'))
    expect(h.match(/<h3/g)).toHaveLength(2)
    expect(classesOf(h, 'dl')).toEqual(expect.arrayContaining(['rounded-lg', 'bg-muted/60', 'grid']))
  })
  it('pairs each label with its value', () => {
    expect(h).toMatch(/<dt[^>]*>Type<\/dt><dd[^>]*>Device control<\/dd>/)
  })
  it('shares one label column across sections, so every value starts at the same x', () => {
    expect(classesOf(h, 'div')).toEqual(expect.arrayContaining(['grid', 'grid-cols-[fit-content(320px)_1fr]']))
    expect(classesOf(h, 'section')).toEqual(expect.arrayContaining(['col-span-2', 'grid-cols-subgrid']))
    expect(classesOf(h, 'dl')).toEqual(expect.arrayContaining(['col-span-2', 'grid-cols-subgrid']))
  })
  it('says None, muted, for an empty value', () => {
    expect(h).toMatch(/<dt[^>]*>Excluded<\/dt><dd[^>]*><span class="[^"]*text-muted-foreground[^"]*">None<\/span><\/dd>/)
  })
})

describe('FilterTabs', () => {
  const OPTS = [{ value: 'open', label: 'Open' }, { value: 'New', label: 'New' }, { value: 'any', label: 'All' }]
  const h = renderToStaticMarkup(<FilterTabs label="Status" value="New" options={OPTS} onChange={() => {}} />)
  const buttons = [...h.matchAll(/<button[^>]*>[^<]*<\/button>/g)].map((m) => m[0])
  it('is a labelled group', () => expect(h).toMatch(/^<div role="group" aria-label="Status" class="flex gap-0.5"/))
  it('renders one plain button per option', () => {
    expect(buttons.map((b) => b.replace(/<[^>]*>/g, ''))).toEqual(['Open', 'New', 'All'])
    for (const b of buttons) expect(b).toContain('type="button"')
  })
  it('marks only the active option as pressed, in brand tint', () => {
    expect(buttons.map((b) => b.match(/aria-pressed="(\w+)"/)?.[1])).toEqual(['false', 'true', 'false'])
    expect(buttons[1]).toMatch(/bg-brand-50 text-brand-700 font-medium/)
    expect(buttons[0]).not.toContain('bg-brand-50')
    expect(buttons[0]).toContain('h-(--ctl-sm) rounded-md px-3 text-sm text-text-tertiary hover:text-foreground')
  })
})
