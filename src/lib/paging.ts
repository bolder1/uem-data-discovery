// Page maths for list pages (IDP full pager). Pure, so the boundaries are tested without a DOM.
import { useState } from 'react'

export const PAGE_SIZES = [10, 25, 50, 100] as const

/** Clamp the page into range and give the 1-based row range it shows. */
export function paginate(total: number, page: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size))
  const p = Math.min(Math.max(1, page), pages)
  return { page: p, pages, start: total ? (p - 1) * size + 1 : 0, end: Math.min(p * size, total) }
}

/** First, last, current ±1; an ellipsis stands for two or more hidden pages (one hidden page is just shown). */
export function pageNumbers(page: number, pages: number): (number | '…')[] {
  const keep = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  return keep.flatMap((n, i) => {
    const gap = i > 0 ? n - keep[i - 1] : 1
    return gap === 1 ? [n] : gap === 2 ? [n - 1, n] : ['…' as const, n]
  })
}

/** Page and size state; back to page 1 whenever resetKey changes (new search or filters). */
export function usePaging(total: number, { resetKey }: { resetKey: string }) {
  const [state, setState] = useState({ page: 1, size: 25 as number, key: resetKey })
  if (state.key !== resetKey) setState({ ...state, page: 1, key: resetKey })
  const { page, pages, start, end } = paginate(total, state.page, state.size)
  return {
    page, pages, start, end, size: state.size,
    setPage: (p: number) => setState((s) => ({ ...s, page: p })),
    setSize: (n: number) => setState((s) => ({ ...s, size: n })),
  }
}

/** A reset key from the values that narrow a list: any change to a value (not only which are set) goes back to page 1. */
export const resetKeyOf = (...values: string[]): string => JSON.stringify(values)
