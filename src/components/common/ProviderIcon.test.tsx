import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { ProviderIcon } from './ProviderIcon'

/** One provider from each category. */
const ONE_EACH = ['aws-s3', 'postgres', 'slack', 'endpoint'] as const
const icons = (lift: boolean) => ONE_EACH.map((id) => renderToStaticMarkup(<ProviderIcon providerId={id} liftOnHover={lift} />))

describe('ProviderIcon — Current look is pinned', () => {
  it('category tints', () => expect(icons(false).map(currentMarkup)).toMatchSnapshot())
  it('muted until hover', () => expect(icons(true).map(currentMarkup)).toMatchSnapshot())
})
