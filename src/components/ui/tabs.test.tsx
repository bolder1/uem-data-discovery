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
