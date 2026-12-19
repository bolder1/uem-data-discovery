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
