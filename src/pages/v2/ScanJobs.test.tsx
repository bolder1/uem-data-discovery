import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { currentMarkup as stripIdp } from '@/lib/classes.test-utils'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { seedScans } from '@/data/scans'

const env = vi.hoisted(() => ({ idp: false }))
vi.mock('@/lib/look', async (orig) => ({ ...(await orig<typeof import('@/lib/look')>()), useIsIdp: () => env.idp }))

const { ScanJobs } = await import('./ScanJobs')
const { ScanCards } = await import('@/components/v2/cards')
/** Current markup, with React's generated ids made stable. */
const currentMarkup = (h: string) => stripIdp(h).replace(/radix-_R_[A-Za-z0-9]*_/g, 'radix-id')

const wrap = (el: React.ReactElement) => renderToStaticMarkup(<MemoryRouter><DataDiscoveryProvider>{el}</DataDiscoveryProvider></MemoryRouter>)
function html({ idp = false } = {}) {
  env.idp = idp
  return wrap(<ScanJobs />)
}

describe('Scan jobs — Current look is pinned', () => {
  it('table view', () => expect(currentMarkup(html())).toMatchSnapshot())
  it('cards view', () => expect(currentMarkup(wrap(<ScanCards scans={seedScans} />))).toMatchSnapshot())
})
