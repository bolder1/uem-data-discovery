import { describe, expect, it } from 'vitest'
import { cn } from './utils'

// cn() must know the look tokens, or a caller's override stops replacing the default
// (h-ctl + h-8 would keep both and the CSS order would win), and a named size could be
// mistaken for a colour and dropped.
describe('cn with look tokens', () => {
  it("lets a caller's height replace a control-height token", () => {
    expect(cn('h-ctl', 'h-8')).toBe('h-8')
    expect(cn('h-ctl-sm', 'h-9')).toBe('h-9')
    expect(cn('size-ctl', 'size-7')).toBe('size-7')
  })

  it('treats text-2xs / text-3xs as sizes, not colours', () => {
    expect(cn('text-2xs', 'text-muted-foreground')).toBe('text-2xs text-muted-foreground')
    expect(cn('text-xs', 'text-2xs')).toBe('text-2xs')
  })
})
