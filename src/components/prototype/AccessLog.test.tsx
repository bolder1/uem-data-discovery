import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AccessLogTable } from './AccessLog'

const render = (el: React.ReactElement) => renderToStaticMarkup(el)

describe('Access log', () => {
  it('lists attempts in the order given, with results', () => {
    const h = render(<AccessLogTable log={[{ at: 2, email: 'b@x', passed: false }, { at: 1, email: 'a@x', passed: true }]} />)
    expect(h.indexOf('b@x')).toBeLessThan(h.indexOf('a@x'))
    expect(h).toContain('Refused')
    expect(h).toContain('Passed')
    expect(h).toContain('>When<')
    expect(h).not.toContain('text-right')
  })
  it('says so when there are none', () => expect(render(<AccessLogTable log={[]} />)).toContain('No sign-in attempts yet.'))
})
