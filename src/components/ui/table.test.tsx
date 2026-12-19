/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'
import { classesOf, withoutIdp } from '@/lib/classes.test-utils'
import { cn } from '@/lib/utils'

const t = (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell>x</TableCell>
      </TableRow>
    </TableBody>
  </Table>
)
const slot = (s: string) => classesOf(t, s)
const slots = ['table-container', 'table-header', 'table-row', 'table-head', 'table-cell']

describe('Table — Current look is pinned', () => {
  it.each(slots)('%s', (s) => expect(withoutIdp(slot(s))).toMatchSnapshot())
})

describe('Table — IDP look', () => {
  const has = (s: string, ...want: string[]) => expect(slot(s)).toEqual(expect.arrayContaining(want))

  it('frames a table only when nothing around it already draws a border', () => {
    has('table-container', 'idp:[&:not(.border_*)]:rounded-lg', 'idp:[&:not(.border_*)]:border')
    expect(slot('table-container')).not.toContain('idp:border')
  })
  it('drops the rule under the header row', () => {
    has('table-header', 'idp:[&_tr]:border-transparent')
  })
  it('draws the header as a 44px grey band with 13px muted labels', () => {
    has('table-head', 'idp:h-head', 'idp:bg-muted', 'idp:text-muted-foreground', 'idp:text-[13px]')
  })
  it('uses hairline row dividers and a grey hover', () => {
    has('table-row', 'idp:border-border-subtle', 'idp:hover:bg-muted')
  })
  it('makes rows 52px', () => {
    has('table-cell', 'idp:h-row')
  })
  it('pads head and cell through the token, so a caller can still override', () => {
    has('table-head', 'px-(--cell-px)')
    has('table-cell', 'px-(--cell-px)')
    expect(cn('px-(--cell-px)', 'pl-4')).toBe('px-(--cell-px) pl-4')
    expect(cn('px-(--cell-px)', 'px-4')).toBe('px-4')
  })
  it('never right-aligns', () => {
    expect(readFileSync(new URL('./table.tsx', import.meta.url), 'utf8')).not.toContain('text-right')
  })
})
