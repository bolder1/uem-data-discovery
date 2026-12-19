import { describe, expect, it } from 'vitest'
import { clearsSelection, toggle, toggleAll, visibleSelected } from './selection'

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

describe('clearsSelection (Esc)', () => {
  const key = (over: Partial<{ key: string; defaultPrevented: boolean; target: unknown }>) =>
    ({ key: 'Escape', defaultPrevented: false, target: null, ...over })
  it('clears on a plain Esc', () => {
    expect(clearsSelection(key({}))).toBe(true)
  })
  it('leaves the selection when a dialog, menu or select already handled Esc', () => {
    expect(clearsSelection(key({ defaultPrevented: true }))).toBe(false)
  })
  it('leaves the selection when Esc is pressed in a text field', () => {
    expect(clearsSelection(key({ target: { tagName: 'INPUT' } }))).toBe(false)
  })
  it('ignores other keys', () => {
    expect(clearsSelection(key({ key: 'Enter' }))).toBe(false)
  })
})
