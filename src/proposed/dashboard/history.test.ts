import { describe, expect, it } from 'vitest'
import { canRedo, canUndo, push, redo, startHistory, undo } from './history'

describe('edit history', () => {
  it('starts with nothing to undo or redo', () => {
    const h = startHistory('a')
    expect(canUndo(h)).toBe(false)
    expect(canRedo(h)).toBe(false)
  })
  it('undoes and redoes in order', () => {
    let h = push(push(startHistory('a'), 'b'), 'c')
    h = undo(h)
    expect(h.present).toBe('b')
    h = undo(h)
    expect(h.present).toBe('a')
    expect(canUndo(h)).toBe(false)
    h = redo(h)
    expect(h.present).toBe('b')
  })
  it('a new edit clears what could be redone', () => {
    const h = push(undo(push(startHistory('a'), 'b')), 'x')
    expect(canRedo(h)).toBe(false)
    expect(h.present).toBe('x')
  })
  it('keeps at most 30 steps back', () => {
    let h = startHistory(0)
    for (let i = 1; i <= 40; i++) h = push(h, i)
    expect(h.past).toHaveLength(30)
  })
  it('undo and redo at the ends change nothing', () => {
    const h = startHistory('a')
    expect(undo(h)).toEqual(h)
    expect(redo(h)).toEqual(h)
  })
})
