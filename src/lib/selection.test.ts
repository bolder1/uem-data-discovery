import { describe, expect, it } from 'vitest'
import { toggle, toggleAll, visibleSelected } from './selection'

const S = (...ids: string[]) => new Set(ids)

describe('selection', () => {
  it('toggle adds then removes one id', () => {
    expect(toggle(S(), 'a')).toEqual(S('a'))
    expect(toggle(S('a'), 'a')).toEqual(S())
  })
  it('toggleAll selects every visible row when any is unselected', () => {
    expect(toggleAll(S('a'), ['a', 'b'])).toEqual(S('a', 'b'))
  })
  it('toggleAll clears the visible rows when all are selected, keeping nothing hidden', () => {
    expect(toggleAll(S('a', 'b', 'z'), ['a', 'b'])).toEqual(S())
  })
  it('only rows still visible count as selected (a filter can never leave hidden rows selected)', () => {
    expect(visibleSelected(S('a', 'z'), ['a', 'b'])).toEqual(['a'])
  })
})
