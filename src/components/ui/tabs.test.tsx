import { describe, expect, it } from 'vitest'
import { Tabs, TabsList, TabsTrigger } from './tabs'
import { classesOf, withoutIdp } from '@/lib/classes.test-utils'
import { IDP_FOCUS } from './look'

const bar = (variant: 'default' | 'line') => (
  <Tabs defaultValue="a">
    <TabsList variant={variant}>
      <TabsTrigger value="a">A</TabsTrigger>
    </TabsList>
  </Tabs>
)
const list = (v: 'default' | 'line') => classesOf(bar(v), 'tabs-list')
const trigger = (v: 'default' | 'line') => classesOf(bar(v), 'tabs-trigger')

describe('Tabs — Current look is pinned', () => {
  it.each(['default', 'line'] as const)('list %s', (v) => expect(withoutIdp(list(v))).toMatchSnapshot())
  it.each(['default', 'line'] as const)('trigger %s', (v) => expect(withoutIdp(trigger(v))).toMatchSnapshot())
})

describe('Tabs — IDP look', () => {
  it('gives the segmented track a grey fill and 2px padding', () => {
    expect(list('default')).toEqual(expect.arrayContaining(['idp:data-[variant=default]:bg-accent', 'idp:data-[variant=default]:p-0.5']))
  })
  it('draws the line tab rule as a hairline', () => {
    expect(list('line')).toContain('idp:data-[variant=line]:border-border-subtle')
  })
  it('greys only inactive labels, so the active tab keeps its colour', () => {
    expect(trigger('line')).toEqual(
      expect.arrayContaining(['idp:data-[state=inactive]:text-text-tertiary', 'idp:data-[state=inactive]:hover:text-foreground']),
    )
    expect(trigger('line').filter((c) => /^idp:text-|^idp:hover:text-/.test(c))).toEqual([])
  })
  it('sets segmented labels in 13px and shows the halo on focus', () => {
    expect(trigger('default')).toEqual(
      expect.arrayContaining(['idp:group-data-[variant=default]/tabs-list:text-[13px]', ...IDP_FOCUS.split(' ')]),
    )
  })
})
