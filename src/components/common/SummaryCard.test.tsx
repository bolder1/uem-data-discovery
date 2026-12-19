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
