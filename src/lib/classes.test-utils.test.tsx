import { describe, expect, it } from 'vitest'
import { classesOf, idpOnly, withoutIdp } from './classes.test-utils'

describe('class-test helpers', () => {
  const el = (
    <div className="outer">
      <span className="a idp:b c idp:hover:d" data-slot="thing" />
    </div>
  )
  it('reads the classes of the element with that data-slot', () => {
    expect(classesOf(el, 'thing')).toEqual(['a', 'idp:b', 'c', 'idp:hover:d'])
  })
  it('splits Current classes from IDP classes', () => {
    const cls = classesOf(el, 'thing')
    expect(withoutIdp(cls)).toBe('a c')
    expect(idpOnly(cls)).toEqual(['idp:b', 'idp:hover:d'])
  })
  it('decodes the HTML entities React escapes in class names', () => {
    expect(classesOf(<i className="[&_tr]:x [&>a]:y" data-slot="e" />, 'e')).toEqual(['[&_tr]:x', '[&>a]:y'])
  })
  it('throws when no element carries the slot', () => {
    expect(() => classesOf(el, 'missing')).toThrow(/missing/)
  })
})
