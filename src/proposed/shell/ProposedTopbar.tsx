import { Link } from 'react-router-dom'
import { Bell, Menu, Palette, Search, Settings } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDataDiscovery } from '@/store/DataDiscoveryContext'
import { ConsoleSwitch } from './ConsoleSwitch'

export function ProposedTopbar({ onMenuClick, onSearch }: { onMenuClick?: () => void; onSearch?: () => void }) {
  const { currentUser } = useDataDiscovery()
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:gap-4 sm:px-6">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onMenuClick}
        className="flex size-9 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:text-foreground lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <button
        type="button"
        onClick={onSearch}
        className="relative mx-auto hidden h-10 w-full max-w-md items-center gap-2 rounded-lg border bg-background pl-3 pr-2 text-sm text-muted-foreground transition-colors hover:border-ring/50 lg:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search devices, policies, settings…</span>
        <kbd className="rounded border bg-secondary px-1.5 py-0.5 text-[11px] font-medium">Ctrl K</kbd>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        <button
          type="button"
          aria-label="Search"
          onClick={onSearch}
          className="flex size-9 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:text-foreground lg:hidden"
        >
          <Search className="size-4" />
        </button>
        <ConsoleSwitch />
        <button
          type="button"
          aria-label="Notifications"
          title="Coming soon"
          className="hidden size-9 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:text-foreground sm:flex"
        >
          <Bell className="size-4" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account"
            className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            GB
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-medium capitalize text-foreground">{currentUser}</p>
              <p className="text-xs text-muted-foreground">Administrator</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/p/appearance">
                <Palette className="size-4" /> Appearance
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/p/settings">
                <Settings className="size-4" /> Settings
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
