import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, FIELDS, SECTIONS } from './sections'
import { diffSettings, loadSettings, serializeSettings } from './settingsStore'

const D = DEFAULT_SETTINGS

describe('settings', () => {
  it('finds no changes between a draft and itself', () => {
    expect(diffSettings(D, { ...D })).toEqual([])
  })

  it('describes a changed number with its unit, before and after', () => {
    const changes = diffSettings(D, { ...D, staleDays: 14 })
    expect(changes).toEqual([
      { key: 'staleDays', label: 'Stale device after', section: 'device-defaults', before: '30 days', after: '14 days' },
    ])
  })

  it('describes toggles and lists in words', () => {
    const changes = diffSettings(D, { ...D, enablePortal: false, allowedPlatforms: ['windows'] })
    expect(changes.map((c) => [c.key, c.before, c.after])).toEqual([
      ['allowedPlatforms', 'Windows, macOS, iOS / iPadOS', 'Windows'],
      ['enablePortal', 'On', 'Off'],
    ])
  })

  it('reads broken storage as the defaults', () => {
    expect(loadSettings('{bad')).toEqual(D)
    expect(loadSettings(null)).toEqual(D)
  })

  it('drops keys it does not know and values of the wrong kind', () => {
    const raw = JSON.stringify({ v: 1, settings: { nope: 1, orgName: 'Acme', enablePortal: 'yes' } })
    const s = loadSettings(raw)
    expect(s).not.toHaveProperty('nope')
    expect(s.orgName).toBe('Acme')
    expect(s.enablePortal).toBe(D.enablePortal)
  })

  it('clamps numbers to their range on load', () => {
    const raw = serializeSettings({ ...D, staleDays: 9999, checkInMinutes: 0 })
    const s = loadSettings(raw)
    const stale = FIELDS.find((f) => f.key === 'staleDays')!
    const checkIn = FIELDS.find((f) => f.key === 'checkInMinutes')!
    expect(s.staleDays).toBe(stale.max)
    expect(s.checkInMinutes).toBe(checkIn.min)
  })

  it('gives every field a section that exists and a default', () => {
    const ids = new Set(SECTIONS.map((s) => s.id))
    for (const f of FIELDS) {
      expect(ids.has(f.section), f.key).toBe(true)
      expect(D, f.key).toHaveProperty(f.key)
    }
  })
})
