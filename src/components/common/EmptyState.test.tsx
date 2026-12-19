import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ShieldCheck } from 'lucide-react'
import { EmptyState } from './EmptyState'
import { rootClasses, withoutIdp } from '@/lib/classes.test-utils'

const el = <EmptyState icon={ShieldCheck} title="No policies yet" description="Create one." action={<button>Create</button>} />
const iconTile = (h: string) => h.match(/<div class="([^"]*size-12[^"]*)"/)?.[1].split(/\s+/) ?? []

describe('EmptyState — Current look is pinned', () => {
  it('root', () => expect(withoutIdp(rootClasses(el))).toMatchSnapshot())
  it('icon tile', () => expect(withoutIdp(iconTile(renderToStaticMarkup(el)))).toMatchSnapshot())
})

describe('EmptyState — IDP look', () => {
  it('drops the dashed card and sets the icon in a round tint', () => {
    const root = rootClasses(el)
    expect(root).toEqual(expect.arrayContaining(['idp:border-0', 'idp:bg-transparent']))
    expect(iconTile(renderToStaticMarkup(el))).toEqual(expect.arrayContaining(['idp:rounded-full', 'idp:bg-muted']))
  })
  it('has a compact version with less padding', () => {
    const root = rootClasses(<EmptyState icon={ShieldCheck} title="T" compact />)
    expect(root).toContain('py-8')
    expect(root).not.toContain('py-16')
  })
})

describe('NoMatches', () => {
  const text = async (props: { query?: string; filtered?: boolean }) => {
    const { NoMatches } = await import('./NoMatches')
    return renderToStaticMarkup(<NoMatches noun="policies" onClear={() => {}} {...props} />).replace(/<[^>]+>/g, '|')
  }
  it('names the search when there is one', async () => {
    const t = await text({ query: 'usb' })
    expect(t).toContain('No policies match “usb”')
    expect(t).toContain('Clear search')
    expect(t).not.toContain('Clear search and filters')
  })
  it('names the filters when there is no search', async () => {
    const t = await text({ filtered: true })
    expect(t).toContain('No policies match these filters')
    expect(t).toContain('Clear filters')
  })
  it('clears both when both narrow the list', async () => {
    expect(await text({ query: 'usb', filtered: true })).toContain('Clear search and filters')
  })
})
