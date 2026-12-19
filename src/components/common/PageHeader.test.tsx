import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PageHeader, type Crumb } from './PageHeader'

const look = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => look.idp }))

const html = (crumbs?: Crumb[]) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PageHeader breadcrumb={crumbs} title="Create policy" description="One flow for every rule." actions={<button>Go</button>} />
    </MemoryRouter>,
  )
const CASES: Record<string, Crumb[] | undefined> = {
  none: undefined,
  'top level': [{ label: 'Policies' }, { label: 'All policies' }],
  'with link': [{ label: 'Policies', to: '/policies' }, { label: 'Create policy' }],
  deep: [{ label: 'Devices', to: '/devices' }, { label: 'iOS', to: '/devices?os=ios' }, { label: 'A7KH' }],
}

describe('PageHeader — Current look is pinned', () => {
  it.each(Object.entries(CASES))('%s', (_, c) => {
    look.idp = false
    expect(html(c)).toMatchSnapshot()
  })
})
