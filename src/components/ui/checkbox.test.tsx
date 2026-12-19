import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Checkbox } from './checkbox'

const html = (checked: boolean | 'indeterminate') => renderToStaticMarkup(<Checkbox aria-label="x" checked={checked} />)

describe('Checkbox — some selected (IDP look)', () => {
  it('fills the box and shows a dash instead of a tick', () => {
    const h = html('indeterminate')
    expect(h).toContain('idp:data-[state=indeterminate]:bg-primary')
    expect(h).toContain('lucide-minus')
    expect(h).toMatch(/lucide-check[^"]*idp:group-data-\[state=indeterminate\]\/checkbox:hidden/)
  })
  it('keeps the dash hidden in the Current look (only idp: classes reveal it)', () => {
    expect(html('indeterminate')).toMatch(/lucide-minus[^"]*\bhidden\b[^"]*idp:group-data-\[state=indeterminate\]\/checkbox:block/)
  })
})
