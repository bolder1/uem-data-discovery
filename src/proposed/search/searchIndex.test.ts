import { describe, expect, it } from 'vitest'
import { buildIndex, registerSearchSource, search, type SearchItem } from './searchIndex'

const index = buildIndex({
  devices: [
    { id: 'd1', name: "Aarav's iPhone", serial: 'A7KTHBUM1U' },
    { id: 'd2', name: 'Finance Mac', serial: 'ZZ9900QQ11' },
  ],
  windowsPolicies: [{ id: 'w1', name: 'Kiosk' }],
  appleProfiles: [{ id: 'a1', name: 'Corporate Wi-Fi' }],
})

describe('Proposed search', () => {
  it('lists the Devices page first for "dev"', () => {
    expect(search(index, 'dev')[0]?.id).toBe('page:devices')
  })
  it('finds a device by serial', () => {
    const hit = search(index, 'zz9900')[0]
    expect(hit?.kind).toBe('device')
    expect(hit?.to).toBe('/p/devices/d2')
  })
  it('returns nothing for a blank query', () => {
    expect(search(index, '   ')).toEqual([])
  })
  it('is case-insensitive', () => {
    expect(search(index, 'KIOSK').map((i) => i.id)).toContain('policy:w1')
  })
  it('ranks label start before word start before contains', () => {
    const items: SearchItem[] = [
      { id: 'c', kind: 'page', label: 'Hotkeys', to: '/p/c' },
      { id: 'b', kind: 'page', label: 'Disk key', to: '/p/b' },
      { id: 'a', kind: 'page', label: 'Keys', to: '/p/a' },
    ]
    expect(search(items, 'key').map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
  it('does not match on the kind hint', () => {
    expect(search(index, 'po').map((i) => i.id)).not.toContain('policy:w1')
  })
  it('keeps every target inside Proposed', () => {
    for (const i of index) expect(i.to.startsWith('/p')).toBe(true)
  })
  it('includes registered sources', () => {
    const off = registerSearchSource(() => [{ id: 'setting:x', kind: 'setting', label: 'Data retention', to: '/p/settings/general' }])
    expect(search(buildIndex({ devices: [], windowsPolicies: [], appleProfiles: [] }), 'retention')[0]?.id).toBe('setting:x')
    off()
    expect(search(buildIndex({ devices: [], windowsPolicies: [], appleProfiles: [] }), 'retention')).toEqual([])
  })
})
