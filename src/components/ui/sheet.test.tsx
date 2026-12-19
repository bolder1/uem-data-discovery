import { describe, expect, it } from 'vitest'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from './sheet'
import { SHEET_CLOSE_CLASS, sheetContentClass, sheetOverlayClass } from './sheet-classes'
import { classesOf, withoutIdp } from '@/lib/classes.test-utils'

const split = (s: string) => s.split(/\s+/).filter(Boolean)
const chrome = (
  <Sheet open>
    <SheetHeader>
      <SheetTitle>T</SheetTitle>
    </SheetHeader>
    <SheetFooter />
  </Sheet>
)
const slot = (s: string) => classesOf(chrome, s)

describe('Sheet — Current look is pinned', () => {
  it('overlay', () => expect(withoutIdp(split(sheetOverlayClass()))).toMatchSnapshot())
  it.each(['right', 'left', 'top', 'bottom'] as const)('content %s', (side) =>
    expect(withoutIdp(split(sheetContentClass(side)))).toMatchSnapshot(),
  )
  it('close button', () => expect(withoutIdp(split(SHEET_CLOSE_CLASS))).toMatchSnapshot())
  it.each(['sheet-header', 'sheet-footer', 'sheet-title'])('%s', (s) => expect(withoutIdp(slot(s))).toMatchSnapshot())
})
