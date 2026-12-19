// The ⋯ menu in a list row's last column (IDP RowMenu). Centred by the caller's cell.
import { EllipsisVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export interface RowMenuItem {
  label: string
  onSelect: () => void
  /** Red, and set apart by a line above it. */
  danger?: boolean
  /** Shown but not runnable now (say why in the label or nearby). */
  disabled?: boolean
}

export function RowMenu({ label, items }: { label: string; items: RowMenuItem[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label}>
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {items.map((it, i) => [
          it.danger && i > 0 && <DropdownMenuSeparator key={`sep-${it.label}`} />,
          <DropdownMenuItem key={it.label} variant={it.danger ? 'destructive' : 'default'} disabled={it.disabled} onSelect={it.onSelect}>
            {it.label}
          </DropdownMenuItem>,
        ])}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
