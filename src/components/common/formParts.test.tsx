import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Callout, Note } from '@/components/common'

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
