// The avatar in the top bar: who's signed in, replay first-time onboarding
// (prototype), and sign out.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DoorOpen, LogOut, RotateCcw, ScrollText } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AccessLogDialog } from '@/components/prototype/AccessLog'
import { HOME_ROLE, ROLE, ROLE_EMAIL, ROLE_NAMES, rolesFor, signOut, switchRole, type Role } from '@/lib/roles'
import { useRestartOnboarding } from '@/lib/useRestartOnboarding'
import { ADMIN } from '@/lib/account'


export function AccountMenu() {
  const navigate = useNavigate()
  const restart = useRestartOnboarding()
  const [logOpen, setLogOpen] = useState(false)
  return (
    <>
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
        {ROLE && HOME_ROLE && (
          <>
            {/* The prototype's own sign-in: a separate group, so the product's demo sign-out above is unchanged. */}
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Prototype · {ROLE_EMAIL}</DropdownMenuLabel>
            {HOME_ROLE === 'designer' && (
              <>
                <DropdownMenuRadioGroup value={ROLE} onValueChange={(v) => { if (v !== ROLE) switchRole(v as Role) }}>
                  {rolesFor(HOME_ROLE).map((r) => (
                    <DropdownMenuRadioItem key={r} value={r}>View as {ROLE_NAMES[r]}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuItem onSelect={() => setLogOpen(true)}><ScrollText />Access log</DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem onSelect={() => signOut()}><DoorOpen />Sign out of prototype</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
    <AccessLogDialog open={logOpen} onOpenChange={setLogOpen} />
    </>
  )
}
