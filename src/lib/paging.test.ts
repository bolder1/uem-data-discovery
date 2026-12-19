import { describe, expect, it } from 'vitest'
import { pageNumbers, paginate, resetKeyOf } from './paging'

describe('paginate', () => {
  it('shows 0–0 of 0 on one page when there are no rows', () => {
    expect(paginate(0, 1, 25)).toEqual({ page: 1, pages: 1, start: 0, end: 0 })
  })
  it('fits a short list on one page', () => {
    expect(paginate(12, 1, 25)).toEqual({ page: 1, pages: 1, start: 1, end: 12 })
  })
  it('ends a partly full last page at the total', () => {
    expect(paginate(140, 6, 25)).toEqual({ page: 6, pages: 6, start: 126, end: 140 })
  })
  it('clamps a page past the end to the last page (page size grew, or filters shrank the list)', () => {
    expect(paginate(140, 9, 50)).toEqual({ page: 3, pages: 3, start: 101, end: 140 })
    expect(paginate(5, 4, 25)).toEqual({ page: 1, pages: 1, start: 1, end: 5 })
  })
  it('clamps page 0 or less to the first page', () => {
    expect(paginate(30, 0, 10).page).toBe(1)
  })
})

describe('pageNumbers', () => {
  it('lists every page when there are few', () => {
    expect(pageNumbers(2, 5)).toEqual([1, 2, 3, 4, 5])
  })
  it('keeps first, last and the pages beside the current one, with gaps between', () => {
    expect(pageNumbers(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10])
  })
  it('needs no gap next to the ends', () => {
    expect(pageNumbers(1, 10)).toEqual([1, 2, '…', 10])
    expect(pageNumbers(10, 10)).toEqual([1, '…', 9, 10])
    expect(pageNumbers(3, 10)).toEqual([1, 2, 3, 4, '…', 10])
  })
})

describe('pageNumbers — one hidden page', () => {
  it('shows the page rather than an ellipsis standing for it', () => {
    expect(pageNumbers(4, 10)).toEqual([1, 2, 3, 4, 5, '…', 10])
  })
})

describe('resetKeyOf', () => {
  it('changes when a filter value or the search text changes, not only which ones are set', () => {
    expect(resetKeyOf('', 'Web')).not.toBe(resetKeyOf('', 'Device control'))
    expect(resetKeyOf('usb', 'any')).not.toBe(resetKeyOf('usb block', 'any'))
    expect(resetKeyOf('usb', 'any')).toBe(resetKeyOf('usb', 'any'))
  })
})
