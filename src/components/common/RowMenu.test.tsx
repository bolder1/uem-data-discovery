import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

// Radix renders menu items in a portal, which a static render leaves empty: pass them through instead.
vi.mock('@/components/ui/dropdown-menu', () => {
  const Pass = ({ children }: { children?: ReactNode }) => <>{children}</>
  return {
    DropdownMenu: Pass, DropdownMenuTrigger: Pass, DropdownMenuContent: Pass,
    DropdownMenuSeparator: () => <hr />,
    DropdownMenuItem: ({ children, disabled, variant }: { children?: ReactNode; disabled?: boolean; variant?: string }) =>
      <div role="menuitem" data-variant={variant} data-disabled={disabled ? '' : undefined}>{children}</div>,
  }
})
const { RowMenu } = await import('./RowMenu')

describe('RowMenu items', () => {
  it('disables an item that cannot run now and leaves the rest enabled', () => {
    const h = renderToStaticMarkup(<RowMenu label="Actions for Chrome 143" items={[
      { label: 'Deploy now', onSelect: () => {}, disabled: true },
      { label: 'Schedule', onSelect: () => {} },
    ]} />)
    expect(h).toMatch(/data-disabled=""[^>]*>Deploy now</)
    expect(h).toMatch(/role="menuitem" data-variant="default">Schedule</)
  })
})
