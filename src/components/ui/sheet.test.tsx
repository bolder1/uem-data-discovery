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

describe('Sheet — IDP look', () => {
  const has = (cls: string[], ...want: string[]) => expect(cls).toEqual(expect.arrayContaining(want))

  it('softens the scrim to ink at 40%', () => has(split(sheetOverlayClass()), 'idp:bg-foreground/40'))
  it('takes its default width from the token, so a sheet that sets its own width keeps it', () => {
    has(split(sheetContentClass('right')), 'sm:max-w-(--sheet-w)')
    expect(sheetContentClass('right', 'sm:max-w-lg')).toContain('sm:max-w-lg')
    expect(sheetContentClass('right', 'sm:max-w-lg')).not.toContain('sm:max-w-(--sheet-w)')
  })
  it('drops the side rule and lifts the panel with a soft shadow', () =>
    has(split(sheetContentClass('right')), 'idp:border-l-0', 'idp:shadow-[0_16px_48px_rgba(33,37,41,0.18)]'))
  it('rules off the header', () => has(slot('sheet-header'), 'idp:px-5', 'idp:py-4', 'idp:border-b', 'idp:border-border-subtle'))
  it('sets the title at 16px', () => has(slot('sheet-title'), 'idp:text-base'))
  it('puts footer actions on the right above a hairline', () =>
    has(slot('sheet-footer'), 'idp:flex-row', 'idp:justify-end', 'idp:px-5', 'idp:py-4', 'idp:border-t', 'idp:border-border-subtle'))
  it('draws close as a 34px square button with a grey hover', () =>
    has(split(SHEET_CLOSE_CLASS), 'idp:size-ctl-sm', 'idp:inline-flex', 'idp:items-center', 'idp:justify-center', 'idp:rounded-md', 'idp:hover:bg-accent'))
})
