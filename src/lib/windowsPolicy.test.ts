import { describe, expect, it } from 'vitest'
import { Settings } from 'lucide-react'
import { CATEGORIES, type CategoryDef, type SettingDef, type WindowsPolicy } from '@/data/windowsPolicySchema'
import {
  buildPolicy,
  copyName,
  firstInvalidCategory,
  effectiveSettings,
  isVisible,
  linkedSections,
  visibleCounts,
  isNameTaken,
  kioskAppProblem,
  managedSettings,
  movePolicy,
  overriddenBy,
  parseNumberInput,
  policyStatus,
  validateCategory,
} from './windowsPolicy'

// A tiny stand-in for a real category: a source choice, a URL that only
// applies to WSUS, a required name, and a day count.
const fixture: CategoryDef = {
  id: 'osUpdates',
  label: 'Fixture',
  description: '',
  icon: Settings,
  sections: [
    {
      id: 'a',
      title: 'A',
      settings: [
        {
          id: 'source',
          label: 'Source',
          kind: 'select',
          options: [
            { value: 'wu', label: 'Windows Update' },
            { value: 'wsus', label: 'WSUS' },
          ],
          liveSource: [],
        },
        {
          id: 'url',
          label: 'URL',
          kind: 'text',
          required: true,
          showWhen: { setting: 'source', in: ['wsus'] },
          liveSource: [],
        },
      ],
    },
    {
      id: 'b',
      title: 'B',
      settings: [
        { id: 'days', label: 'Days', kind: 'number', min: 0, max: 365, liveSource: [] },
        { id: 'tags', label: 'Tags', kind: 'chips', liveSource: [] },
      ],
    },
  ],
}

const policy = (p: Partial<WindowsPolicy> & { id: string }): WindowsPolicy => ({
  name: p.id,
  description: '',
  order: 1,
  enabled: true,
  categories: {},
  groupIds: [],
  audit: { at: '', by: '' },
  ...p,
})

describe('effectiveSettings', () => {
  it('effectiveSettings drops values whose showWhen is false', () => {
    expect(effectiveSettings(fixture, { source: 'wu', url: 'http://x' })).toEqual({ source: 'wu' })
    expect(effectiveSettings(fixture, { source: 'wsus', url: 'http://x' })).toEqual({
      source: 'wsus',
      url: 'http://x',
    })
  })

  it('effectiveSettings drops empty strings and empty arrays', () => {
    expect(effectiveSettings(fixture, { source: '', tags: [], days: 0 })).toEqual({ days: 0 })
  })
})

describe('isVisible', () => {
  it('isVisible requires every condition when showWhen is a list', () => {
    const both: SettingDef = {
      id: 'driver',
      label: 'Driver',
      kind: 'text',
      showWhen: [
        { setting: 'source', in: ['wsus'] },
        { setting: 'days', in: [1] },
      ],
      liveSource: [],
    }
    expect(isVisible(fixture, both, { source: 'wsus', days: 1 })).toBe(true)
    expect(isVisible(fixture, both, { source: 'wsus', days: 2 })).toBe(false)
    expect(isVisible(fixture, both, { source: 'wu', days: 1 })).toBe(false)
  })
})

describe('managedSettings', () => {
  it('managedSettings returns schema order, not insertion order', () => {
    const rows = managedSettings(fixture, { days: 5, source: 'wu' })
    expect(rows.map((r) => r.setting.id)).toEqual(['source', 'days'])
  })
})

describe('buildPolicy', () => {
  it('buildPolicy omits categories not chosen', () => {
    const result = buildPolicy(
      {
        name: ' Test ',
        description: '',
        chosen: ['osUpdates'],
        values: { osUpdates: { source: 'wu' }, kiosk: { appType: 'browser' } },
        groupIds: [],
      },
      4,
      [fixture],
    )
    expect(Object.keys(result.categories)).toEqual(['osUpdates'])
    expect(result.name).toBe('Test')
    expect(result.order).toBe(4)
    expect(result.enabled).toBe(true)
  })
})

describe('policyStatus', () => {
  it('maps enabled and groups to a status', () => {
    expect(policyStatus(policy({ id: 'a', enabled: false }))).toBe('off')
    expect(policyStatus(policy({ id: 'a' }))).toBe('notAssigned')
    expect(policyStatus(policy({ id: 'a', groupIds: ['g'] }))).toBe('active')
  })
})

describe('overriddenBy', () => {
  const A = policy({ id: 'A', order: 1, groupIds: ['g'], categories: { osUpdates: { x: 1 } } })
  const B = policy({
    id: 'B',
    order: 2,
    groupIds: ['g'],
    categories: { osUpdates: { x: 2 }, kiosk: { y: 1 } },
  })

  it('names the higher-ranked policy that shares a group and a category', () => {
    expect(overriddenBy(B, [A, B])).toEqual([{ policyId: 'A', categoryId: 'osUpdates' }])
    expect(overriddenBy(A, [A, B])).toEqual([])
  })

  it('ignores disabled policies and policies on other groups', () => {
    expect(overriddenBy(B, [{ ...A, enabled: false }, B])).toEqual([])
    expect(overriddenBy(B, [{ ...A, groupIds: ['h'] }, B])).toEqual([])
  })
})

describe('isNameTaken', () => {
  const all = [policy({ id: 'k', name: 'Kiosk' })]
  it('isNameTaken is case- and whitespace-insensitive and ignores the policy itself', () => {
    expect(isNameTaken('  kiosk ', all)).toBe(true)
    expect(isNameTaken('kiosk', all, 'k')).toBe(false)
    expect(isNameTaken('Other', all)).toBe(false)
  })
})

describe('parseNumberInput', () => {
  it('treats empty as not configured and validates the rest', () => {
    expect(parseNumberInput('')).toEqual({})
    expect(parseNumberInput('  ')).toEqual({})
    expect(parseNumberInput('12')).toEqual({ value: 12 })
    expect(parseNumberInput('-1', 0)).toEqual({ error: 'Must be 0 or more' })
    expect(parseNumberInput('abc')).toEqual({ error: 'Enter a number' })
    expect(parseNumberInput('500', 0, 365)).toEqual({ error: 'Must be 365 or less' })
  })
})

describe('movePolicy', () => {
  const list = [
    policy({ id: 'a', order: 1 }),
    policy({ id: 'b', order: 2 }),
    policy({ id: 'c', order: 3 }),
  ]
  it('swaps with the neighbour and renumbers', () => {
    const next = movePolicy(list, 'c', 'up')
    expect(next.map((p) => p.id)).toEqual(['a', 'c', 'b'])
    expect(next.map((p) => p.order)).toEqual([1, 2, 3])
  })
  it('is a no-op at the ends', () => {
    expect(movePolicy(list, 'a', 'up').map((p) => p.id)).toEqual(['a', 'b', 'c'])
    expect(movePolicy(list, 'c', 'down').map((p) => p.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('kioskAppProblem', () => {
  const msg = "Kiosk app is not in this policy's App Catalog"
  it('kioskAppProblem flags a single app missing from App Catalog', () => {
    expect(
      kioskAppProblem({
        categories: { kiosk: { appType: 'singleApp', app: 'teams' }, appCatalog: { apps: ['teams'] } },
      }),
    ).toBeNull()
    expect(
      kioskAppProblem({
        categories: { kiosk: { appType: 'singleApp', app: 'teams' }, appCatalog: { apps: [] } },
      }),
    ).toBe(msg)
    expect(kioskAppProblem({ categories: { kiosk: { appType: 'singleApp', app: 'teams' } } })).toBe(msg)
    expect(kioskAppProblem({ categories: { kiosk: { appType: 'browser' } } })).toBeNull()
  })
})

describe('validateCategory', () => {
  it('validateCategory flags a required visible setting and ignores a required hidden one', () => {
    expect(validateCategory(fixture, { source: 'wsus' })).toEqual({ url: 'Required' })
    expect(validateCategory(fixture, { source: 'wu' })).toEqual({})
  })
  it('validateCategory reports number errors', () => {
    expect(validateCategory(fixture, { days: -2 })).toEqual({ days: 'Must be 0 or more' })
  })
})

describe('copyName', () => {
  const named = (...names: string[]) => names.map((name, i) => ({ id: `p${i}`, name }) as WindowsPolicy)

  it('uses "(copy)" when that name is free', () => {
    expect(copyName('Kiosk', named('Kiosk'))).toBe('Kiosk (copy)')
  })

  it('counts up when "(copy)" is taken, ignoring case and spaces', () => {
    expect(copyName('Kiosk', named('Kiosk', 'kiosk  (COPY)'))).toBe('Kiosk (copy 2)')
    expect(copyName('Kiosk', named('Kiosk', 'Kiosk (copy)', 'Kiosk (copy 2)'))).toBe('Kiosk (copy 3)')
  })
})

describe('firstInvalidCategory', () => {
  it('returns the first chosen category with errors, in chosen order', () => {
    expect(firstInvalidCategory(['osUpdates', 'kiosk'], {})).toBe('kiosk')
  })

  it('returns null when every chosen category is valid', () => {
    expect(firstInvalidCategory(['osUpdates'], {})).toBeNull()
  })

  it('ignores categories that are not chosen', () => {
    expect(firstInvalidCategory(['osUpdates'], { kiosk: {} })).toBeNull()
  })
})

describe('section links', () => {
  const os = CATEGORIES.find((c) => c.id === 'osUpdates')!

  it('lists sections whose settings depend on this section', () => {
    expect(linkedSections(os, 'install')).toEqual(['source', 'schedule'])
  })

  it('has no links for a section nothing depends on', () => {
    expect(linkedSections(os, 'restarts')).toEqual([])
  })

  it('counts visible settings per section', () => {
    expect(visibleCounts(os, {}).schedule).toBe(0)
    expect(visibleCounts(os, { autoUpdate: 'scheduled' }).schedule).toBe(3)
  })
})
