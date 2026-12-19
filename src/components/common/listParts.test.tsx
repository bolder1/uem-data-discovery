import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PageBar, RowMenu } from '@/components/common'

describe('PageBar', () => {
  it('puts the left group before the right group in one wrapping bar', () => {
    const h = renderToStaticMarkup(<PageBar left={<input aria-label="Search" />} right={<button>Create</button>} />)
    expect(h).toContain('data-slot="page-bar"')
    expect(h.indexOf('Search')).toBeLessThan(h.indexOf('Create'))
    expect(h).toMatch(/class="[^"]*\bflex-wrap\b[^"]*\bjustify-between\b/)
  })
})

describe('RowMenu', () => {
  it('is a small ghost icon button named for its row', () => {
    const h = renderToStaticMarkup(<RowMenu label="Actions for Finance USB" items={[{ label: 'Open', onSelect: () => {} }]} />)
    expect(h).toContain('aria-label="Actions for Finance USB"')
    expect(h).toContain('data-variant="ghost"')
    expect(h).toContain('data-size="icon-sm"')
    expect(h).toContain('lucide-ellipsis-vertical')
  })
})

describe('Pager', () => {
  it('shows rows per page, the range and the current page', async () => {
    const { Pager } = await import('@/components/common')
    const h = renderToStaticMarkup(<Pager page={1} pages={6} size={25} total={140} onPage={() => {}} onSize={() => {}} />)
    expect(h).toContain('Rows per page')
    expect(h).toContain('1–25 of 140')
    expect(h).toMatch(/aria-current="page"[^>]*>1</)
    expect(h).toContain('aria-label="Previous page"')
    expect(h).toContain('aria-label="Next page"')
  })
})
