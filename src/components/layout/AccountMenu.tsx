// The avatar in the top bar: who's signed in, replay first-time onboarding
// (prototype), and sign out.
import { useNavigate } from 'react-router-dom'
import { LogOut, RotateCcw } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRestartOnboarding } from '@/lib/useRestartOnboarding'
import { ADMIN } from '@/lib/account'


export function AccountMenu() {
  const navigate = useNavigate()
  const restart = useRestartOnboarding()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account: ${ADMIN.name}`}
        className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        {ADMIN.initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="font-normal">
          <p className="text-sm font-medium text-foreground">{ADMIN.name}</p>
          <p className="text-xs text-muted-foreground">{ADMIN.email} · {ADMIN.role}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Replay first-time onboarding</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => restart('a')}><RotateCcw />Option A · Guided setup</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => restart('b')}><RotateCcw />Option B · Questions, then explore</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/signed-out')}><LogOut />Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
