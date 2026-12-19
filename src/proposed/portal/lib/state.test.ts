import { describe, expect, it } from 'vitest'
import { daysSinceCheckIn, inventory } from '@/data/deviceInventory'
import { diffConfig } from './diff'
import { decideRequest, demoDeviceId, latestVersion, loadPortal, pendingApprovalCount, portalDevices, publish, seedPortal, serializePortal, submitRequest, syncDevice } from './state'

describe('portal state', () => {
  it('falls back to the seed on unreadable storage', () => {
    expect(loadPortal('{bad').versions).toHaveLength(seedPortal().versions.length)
    expect(loadPortal(JSON.stringify({ v: 99 })).requests).toHaveLength(seedPortal().requests.length)
    expect(loadPortal(null).draft.catalog.length).toBeGreaterThan(0)
  })

  it('round-trips through storage', () => {
    const s = seedPortal()
    expect(loadPortal(serializePortal(s))).toEqual(s)
  })

  it('publish bumps the version and leaves nothing unpublished', () => {
    const s0 = seedPortal()
    const edited = { ...s0, draft: { ...s0.draft, branding: { ...s0.draft.branding, heading: 'Changed' } } }
    const s1 = publish(edited, 'New heading', 'Gautam')
    expect(latestVersion(s1).version).toBe(latestVersion(s0).version + 1)
    expect(diffConfig(latestVersion(s1).config, s1.draft)).toHaveLength(0)
  })

  it('approving with Add to catalog adds the app to the draft catalog', () => {
    const s0 = seedPortal()
    const r = s0.requests.find((x) => x.status === 'pending' && !s0.draft.catalog.some((a) => a.name === x.appName))!
    const s1 = decideRequest(s0, r.id, 'approved', '', 'Gautam', { addToCatalog: true })
    expect(s1.draft.catalog.some((a) => a.name === r.appName)).toBe(true)
    expect(s1.requests.find((x) => x.id === r.id)?.status).toBe('approved')
    expect(pendingApprovalCount(s1)).toBe(pendingApprovalCount(s0) - 1)
  })

  it('a request that is already decided cannot be decided again', () => {
    const s0 = seedPortal()
    const r = s0.requests.find((x) => x.status === 'denied')!
    expect(decideRequest(s0, r.id, 'approved', '', 'Gautam')).toBe(s0)
  })

  it('lists every Apple device in the UEM inventory', () => {
    const apple = inventory.filter((d) => ['iOS', 'iPadOS', 'macOS'].includes(d.platform))
    expect(portalDevices(seedPortal())).toHaveLength(apple.length)
  })

  it('every seeded request points at a real device, so requesters are UEM users', () => {
    const s = seedPortal()
    const ids = new Set(portalDevices(s).map((d) => d.id))
    expect(s.requests.every((r) => ids.has(r.deviceId))).toBe(true)
  })

  it('counts pending approvals', () => {
    const s = seedPortal()
    expect(pendingApprovalCount(s)).toBe(s.requests.filter((r) => r.status === 'pending').length)
  })

  it('syncing a device brings it to the latest version', () => {
    const s0 = publish(seedPortal(), 'v', 'Gautam')
    const id = portalDevices(s0)[0].id
    const s1 = syncDevice(s0, id)
    expect(portalDevices(s1).find((d) => d.id === id)?.syncedVersion).toBe(latestVersion(s1).version)
  })

  it('has a real demo device for every platform and audience in the preview', () => {
    const devices = portalDevices(seedPortal())
    for (const platform of ['macOS', 'iPadOS', 'iOS'] as const)
      for (const who of ['teacher', 'student'] as const) {
        const d = devices.find((x) => x.id === demoDeviceId(devices, platform, who))
        expect(d?.platform).toBe(platform)
      }
  })

  it('shows a device as last synced as long ago as the Devices page says it checked in', () => {
    const d = inventory[0]
    const p = portalDevices(seedPortal()).find((x) => x.id === d.id)!
    const days = (Date.now() - new Date(p.lastSync).getTime()) / 86_400_000
    expect(Math.abs(days - daysSinceCheckIn(d))).toBeLessThan(0.01)
  })

  it('approves a new request on arrival when approval is off', () => {
    const s0 = seedPortal()
    const deviceId = portalDevices(s0)[0].id
    const r = { appName: 'Figma', inCatalog: false, answers: {}, fields: [], deviceId }
    expect(submitRequest(s0, 'r-new', r).requests[0].status).toBe('pending')
    const auto = submitRequest(s0, 'r-new', r, { autoApprove: true }).requests[0]
    expect(auto.status).toBe('approved')
    expect(auto.decidedBy).toBe('Settings')
  })
})
