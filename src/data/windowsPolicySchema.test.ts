import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './windowsPolicySchema'
import { LIVE_SETTINGS } from './windowsLiveInventory'
import { conditionSettings } from '@/lib/windowsPolicy'
import { seedWindowsPolicies } from './windowsPolicies'

const all = CATEGORIES.flatMap((c) =>
  c.sections.flatMap((s) => s.settings.map((setting) => ({ cat: c, section: s, setting }))),
)

describe('windows policy schema', () => {
  it('every live setting is covered', () => {
    const covered = new Set(all.flatMap((r) => r.setting.liveSource))
    const missing = LIVE_SETTINGS.filter((l) => !covered.has(l))
    expect(missing).toEqual([])
  })

  it("no liveSource points at a label that isn't in the inventory", () => {
    const known = new Set(LIVE_SETTINGS)
    const unknown = all.flatMap((r) => r.setting.liveSource).filter((l) => !known.has(l))
    expect(unknown).toEqual([])
  })

  it('setting ids are unique within a category', () => {
    for (const c of CATEGORIES) {
      const ids = c.sections.flatMap((s) => s.settings.map((x) => x.id))
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), c.id).toEqual([])
    }
  })

  it('every showWhen refers to a setting earlier in the same category', () => {
    for (const c of CATEGORIES) {
      const seen: string[] = []
      for (const s of c.sections.flatMap((x) => x.settings)) {
        for (const dep of conditionSettings(s)) expect(seen, `${c.id}.${s.id}`).toContain(dep)
        seen.push(s.id)
      }
    }
  })

  it('no section has more than 12 non-advanced settings', () => {
    const over = CATEGORIES.flatMap((c) =>
      c.sections
        .filter((s) => s.settings.filter((x) => !x.advanced).length > 12)
        .map((s) => `${c.id}/${s.id}`),
    )
    expect(over).toEqual([])
  })

  it('categories are in spec order with spec labels', () => {
    expect(CATEGORIES.map((c) => c.label)).toEqual([
      'App Catalog',
      'Kiosk',
      'Device Restrictions',
      'OS Updates',
      'BitLocker',
      'Defender',
      'Passwords & Lock Screen',
      'Certificates',
    ])
  })

  it('only Windows 11 account settings carry minOs 11', () => {
    const win11 = all.filter((r) => r.setting.minOs === 11)
    const accounts = CATEGORIES.find((c) => c.id === 'passwords')!.sections.find(
      (s) => s.id === 'accounts',
    )!.settings
    expect(win11.map((r) => r.setting.id).sort()).toEqual(accounts.map((s) => s.id).sort())
  })

  it('seed policies only use schema setting ids and valid option values', () => {
    const problems: string[] = []
    for (const p of seedWindowsPolicies) {
      for (const [catId, values] of Object.entries(p.categories)) {
        const cat = CATEGORIES.find((c) => c.id === catId)
        if (!cat) {
          problems.push(`${p.name}: unknown category ${catId}`)
          continue
        }
        const defs = cat.sections.flatMap((s) => s.settings)
        for (const [key, value] of Object.entries(values ?? {})) {
          const def = defs.find((d) => d.id === key)
          if (!def) problems.push(`${p.name}: ${catId}.${key}`)
          else if (def.options && !(Array.isArray(value) ? value : [value]).every((v) => def.options!.some((o) => o.value === v)))
            problems.push(`${p.name}: ${catId}.${key}=${String(value)}`)
        }
      }
    }
    expect(problems).toEqual([])
    expect(seedWindowsPolicies.map((p) => p.order)).toEqual([1, 2, 3])
  })

  it('options exist for every choice control', () => {
    const bad = all
      .filter((r) => ['toggle', 'select', 'multiselect'].includes(r.setting.kind))
      .filter((r) => !r.setting.options?.length)
      .map((r) => `${r.cat.id}.${r.setting.id}`)
    expect(bad).toEqual([])
  })
})
