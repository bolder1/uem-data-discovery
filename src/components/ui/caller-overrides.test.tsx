/// <reference types="node" />
// Final review fixes: under the IDP look a caller's own class must still win.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { Input } from './input'
import { Sheet, SheetFooter, SheetHeader } from './sheet'
import { IDP_FIELD } from './look'
import { classesOf, idpOnly } from '@/lib/classes.test-utils'

const css = readFileSync(new URL('../../index.css', import.meta.url), 'utf8')
const blockOf = (sel: string) => { const s = css.indexOf(`${sel} {`); return css.slice(s, css.indexOf('}', s)) }

const footer = (className?: string) => classesOf(<Sheet open><SheetFooter className={className} /></Sheet>, 'sheet-footer')
const header = (className?: string) => classesOf(<Sheet open><SheetHeader className={className} /></Sheet>, 'sheet-header')

describe('Sheet header/footer keep the caller layout under IDP', () => {
  it('footer does not force right alignment (callers use justify-between)', () => {
    expect(idpOnly(footer('flex-row justify-between')).join(' ')).not.toMatch(/justify|flex-row/)
    expect(footer('flex-row justify-between')).toContain('justify-between')
  })

  it('padding comes from --sheet-px, not idp: classes', () => {
    for (const cls of [header(), footer()]) {
      expect(idpOnly(cls).join(" ")).not.toMatch(/idp:p[xytblr]?-/)
      expect(cls).toContain('px-(--sheet-px)')
    }
    expect(blockOf(':root')).toMatch(/--sheet-px:\s*1rem;/)
    expect(blockOf("[data-look='idp']")).toMatch(/--sheet-px:\s*1\.25rem;/)
  })

  it('a caller pr-14 / pb-0 / p-6 keeps its padding', () => {
    expect(header('pr-14')).toContain('pr-14')
    expect(header('pb-0')).toContain('pb-0')
    expect(header('p-6')).not.toContain('px-(--sheet-px)')
  })
})

describe('Ghost button colours yield to the caller under IDP', () => {
  const ghost = (className?: string) => classesOf(<Button variant="ghost" className={className}>x</Button>, 'button')

  it('has no idp: colour classes; colours come from --ghost-fg / --ghost-hover-fg', () => {
    expect(idpOnly(ghost()).join(' ')).not.toMatch(/text-|bg-/)
    expect(ghost()).toContain('text-(--ghost-fg)')
    expect(ghost()).toContain('hover:text-(--ghost-hover-fg)')
    expect(blockOf("[data-look='idp']")).toMatch(/--ghost-fg:/)
    expect(blockOf("[data-look='idp']")).toMatch(/--ghost-hover-fg:/)
    expect(blockOf(':root')).toMatch(/--ghost-fg:\s*currentColor;/)
  })

  it('a caller text-primary and danger hover replace the token classes', () => {
    const cls = ghost('text-primary hover:bg-danger-50 hover:text-danger-600')
    expect(cls).toContain('text-primary')
    expect(cls).toContain('hover:text-danger-600')
    expect(cls).not.toContain('text-(--ghost-fg)')
    expect(cls).not.toContain('hover:text-(--ghost-hover-fg)')
  })
})

describe('Error state survives IDP hover and focus', () => {
  it('fields keep the red edge and red ring when invalid', () => {
    for (const c of ['idp:aria-invalid:border-destructive', 'idp:aria-invalid:hover:border-destructive',
      'idp:aria-invalid:focus-visible:border-destructive', 'idp:aria-invalid:focus-visible:ring-destructive/20']) {
      expect(IDP_FIELD.split(' ')).toContain(c)
    }
    expect(classesOf(<Input aria-invalid />, 'input')).toContain('idp:aria-invalid:hover:border-destructive')
  })

  it('a focused destructive button keeps a red focus ring', () => {
    const cls = classesOf(<Button variant="destructive">Delete</Button>, 'button')
    expect(cls).toContain('idp:data-[variant=destructive]:focus-visible:border-danger-500')
    expect(cls).toContain('idp:data-[variant=destructive]:focus-visible:ring-danger-500/20')
  })
})
