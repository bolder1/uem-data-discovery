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

describe('backCrumb', () => {
  it('is the last crumb with a link, or nothing', async () => {
    const { backCrumb } = await import('./PageHeader')
    expect(backCrumb(undefined)).toBeUndefined()
    expect(backCrumb([])).toBeUndefined()
    expect(backCrumb(CASES['top level'])).toBeUndefined()
    expect(backCrumb(CASES['with link'])).toEqual({ label: 'Policies', to: '/policies' })
    expect(backCrumb(CASES.deep)).toEqual({ label: 'iOS', to: '/devices?os=ios' })
    expect(backCrumb([{ label: 'A', to: '/a' }, { label: 'B', to: '/b' }])).toEqual({ label: 'B', to: '/b' })
  })
})

describe('PageHeader — IDP look', () => {
  it('shows one back arrow to the parent instead of a trail', () => {
    look.idp = true
    const h = html(CASES.deep)
    expect(h).toContain('data-slot="back-crumb"')
    expect(h).toContain('href="/devices?os=ios"')
    expect(h).toContain('lucide-arrow-left')
    expect(h).not.toContain('lucide-chevron-right')
    expect(h).not.toContain('>Devices<')
  })
  it('shows no crumb on a top-level page', () => {
    look.idp = true
    expect(html(CASES['top level'])).not.toContain('back-crumb')
    expect(html(CASES['top level'])).not.toContain('All policies')
  })
  it('sets a 20px bold title and a grey caption of at most 68 characters', () => {
    look.idp = true
    const h = html(CASES['with link'])
    expect(h).toMatch(/<h1 class="[^"]*\btext-xl\b[^"]*\bfont-bold\b/)
    expect(h).toMatch(/<p class="[^"]*\bmax-w-\[68ch\][^"]*\btext-text-tertiary\b/)
  })
})
