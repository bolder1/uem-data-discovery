import { describe, expect, it } from 'vitest'
import { Input } from './input'
import { Textarea } from './textarea'
import { Select, SelectTrigger, SelectValue } from './select'
import { Switch } from './switch'
import { classesOf, withoutIdp } from '@/lib/classes.test-utils'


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
