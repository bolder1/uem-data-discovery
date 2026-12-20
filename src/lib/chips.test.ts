import { describe, expect, it } from 'vitest'
import { narrowedByFilters } from './chips'

describe('narrowedByFilters', () => {
  it('is false for a search alone, so the button says "Clear search"', () =>
    expect(narrowedByFilters([{ key: 'q' }])).toBe(false))
  it('is true once any filter or the scan chip is set', () => {
    expect(narrowedByFilters([{ key: 'q' }, { key: 'scan' }])).toBe(true)
    expect(narrowedByFilters([{ key: 'severity' }])).toBe(true)
  })
  it('is false with no chips', () => expect(narrowedByFilters([])).toBe(false))
})
