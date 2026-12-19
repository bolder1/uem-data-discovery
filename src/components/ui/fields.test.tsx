import { describe, expect, it } from 'vitest'
import { Input } from './input'
import { Textarea } from './textarea'
import { Select, SelectTrigger, SelectValue } from './select'
import { Switch } from './switch'
import { classesOf, idpOnly, withoutIdp } from '@/lib/classes.test-utils'
import { IDP_FIELD } from './look'


const fields = {
  input: () => classesOf(<Input />, 'input'),
  textarea: () => classesOf(<Textarea />, 'textarea'),
  'select-trigger default': () =>
    classesOf(<Select><SelectTrigger><SelectValue /></SelectTrigger></Select>, 'select-trigger'),
  'select-trigger sm': () =>
    classesOf(<Select><SelectTrigger size="sm"><SelectValue /></SelectTrigger></Select>, 'select-trigger'),
}
const sw = (slot: string) => classesOf(<Switch />, slot)

describe('Fields — Current look is pinned', () => {
  it.each(Object.entries(fields))('%s', (_, get) => expect(withoutIdp(get())).toMatchSnapshot())
  it.each(['switch', 'switch-thumb'])('%s', (s) => expect(withoutIdp(sw(s))).toMatchSnapshot())
})

describe('Fields — IDP look', () => {
  it.each(Object.entries(fields))('%s drops the shadow, darkens on hover and shows the halo', (_, get) => {
    expect(get()).toEqual(expect.arrayContaining(IDP_FIELD.split(' ')))
  })
  it.each(Object.entries(fields))('%s keeps the Current disabled look (no IDP override)', (_, get) => {
    expect(idpOnly(get()).filter((c) => c.startsWith('idp:disabled:'))).toEqual([])
  })
  it('draws a 44x24 switch: white with a grey edge when off, blue when on', () => {
    expect(sw('switch')).toEqual(
      expect.arrayContaining([
        'idp:data-[size=default]:h-6', 'idp:data-[size=default]:w-11',
        'idp:data-[state=unchecked]:bg-background', 'idp:data-[state=unchecked]:border-gray-600',
        'idp:data-[state=checked]:bg-primary',
      ]),
    )
  })
  it('moves an 18px knob 2px from each end, grey when off', () => {
    expect(sw('switch-thumb')).toEqual(
      expect.arrayContaining([
        'idp:group-data-[size=default]/switch:size-[18px]',
        'idp:group-data-[size=default]/switch:data-[state=checked]:translate-x-[22px]', 'idp:group-data-[size=default]/switch:data-[state=unchecked]:translate-x-0.5',
        'idp:data-[state=unchecked]:bg-gray-700',
      ]),
    )
  })
})
