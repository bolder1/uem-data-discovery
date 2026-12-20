import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { ProviderIcon } from './ProviderIcon'

/** One provider from each category. */
const ONE_EACH = ['aws-s3', 'postgres', 'slack', 'endpoint'] as const
const icons = (lift: boolean) => ONE_EACH.map((id) => renderToStaticMarkup(<ProviderIcon providerId={id} muted={lift} liftOnHover={lift} />))

describe('ProviderIcon — Current look is pinned', () => {
  it('category tints', () => expect(icons(false).map(currentMarkup)).toMatchSnapshot())
  it('muted until hover', () => expect(icons(true).map(currentMarkup)).toMatchSnapshot())
})

describe('ProviderIcon — IDP look', () => {
  it('draws every category on one neutral tile', () => {
    for (const h of icons(false)) expect(h).toContain('idp:bg-muted idp:text-foreground')
  })
  it('turns brand on hover and keyboard focus, never a category hue', () => {
    for (const h of icons(true)) {
      expect(h).toContain('idp:group-hover:bg-brand-50 idp:group-hover:text-brand')
      expect(h).toContain('idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand')
    }
  })
})
