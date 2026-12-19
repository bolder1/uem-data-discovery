import { describe, expect, it } from 'vitest'
import { categoryById } from '@/data/windowsPolicySchema'
import { validateCategory } from '@/lib/windowsPolicy'
import {
  APPLE_TEMPLATES,
  findTemplate,
  MINIORANGE_TEMPLATES,
  loadTemplates,
  templateSummary,
  templateToDraft,
} from '@/data/policyTemplates'

describe('policy templates', () => {
  it('fills every Windows template with settings that pass validation', () => {
    for (const t of MINIORANGE_TEMPLATES.filter((x) => x.platform === 'windows')) {
      for (const [id, values] of Object.entries(t.windows ?? {})) {
        expect(validateCategory(categoryById(id as never), values ?? {}), `${t.id}/${id}`).toEqual({})
      }
    }
  })

  it('ships six Windows templates and four Apple templates', () => {
    expect(MINIORANGE_TEMPLATES.filter((t) => t.platform === 'windows')).toHaveLength(6)
    expect(MINIORANGE_TEMPLATES.filter((t) => t.platform === 'apple')).toHaveLength(4)
  })

  it('gives every template its own id', () => {
    const ids = MINIORANGE_TEMPLATES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps the Apple editor templates in their old order with their old keys', () => {
    expect(APPLE_TEMPLATES.map((t) => t.key)).toEqual(['blank', 'baseline', 'kiosk', 'network'])
    expect(APPLE_TEMPLATES[1].keys).toEqual(['passcode', 'restrictions', 'wifi', 'lockmsg'])
  })

  it('copies a template into a draft without sharing its objects', () => {
    const t = MINIORANGE_TEMPLATES.find((x) => x.id === 'win-bitlocker')!
    const draft = templateToDraft(t)
    expect(draft.chosen).toContain('bitlocker')
    expect(draft.values!.bitlocker).toEqual(t.windows!.bitlocker)
    expect(draft.values!.bitlocker).not.toBe(t.windows!.bitlocker)
  })

  it('summarises a template as categories with a setting count', () => {
    const t = MINIORANGE_TEMPLATES.find((x) => x.id === 'win-bitlocker')!
    const s = templateSummary(t)
    expect(s[0].category).toBe('BitLocker')
    expect(s[0].count).toBe(Object.keys(t.windows!.bitlocker!).length)
  })

  it('reads a broken saved list as empty', () => {
    expect(loadTemplates('{bad')).toEqual([])
    expect(loadTemplates(null)).toEqual([])
  })

  it('finds your own template before the store and ignores a missing id', () => {
    const mine = { ...MINIORANGE_TEMPLATES[0], id: 'tpl-1', name: 'Mine', source: 'yours' as const }
    expect(findTemplate('tpl-1', [mine])?.name).toBe('Mine')
    expect(findTemplate('win-kiosk', [mine])?.name).toBe('Kiosk')
    expect(findTemplate('nope', [mine])).toBeUndefined()
    expect(findTemplate(null, [mine])).toBeUndefined()
  })
})
