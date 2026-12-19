import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { ProductShowcase } from './ProductShowcase'

const html = () => renderToStaticMarkup(<ProductShowcase />)

describe('Product showcase — Current look is pinned', () => {
  it('first slide', () => expect(currentMarkup(html())).toMatchSnapshot())
})
