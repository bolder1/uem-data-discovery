// Prototype sign-in screen. No real credentials: the prototype assumes the admin
// is already authenticated, so "Sign in" just goes back in. The second choice
// replays the first sign-in of a brand-new tenant.
import { useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { OnboardingFrame } from '@/components/onboarding/parts'
import { ADMIN } from '@/lib/account'
import { useOnboardingVariant } from '@/lib/designVariant'
import { useRestartOnboarding } from '@/lib/useRestartOnboarding'

export function SignedOut() {
  const navigate = useNavigate()
  const restart = useRestartOnboarding()
  const [variant] = useOnboardingVariant()
  return (
    <OnboardingFrame>
      <Card className="mx-auto max-w-md gap-6 p-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight idp:font-bold">You’re signed out</h1>
          <p className="text-sm text-muted-foreground idp:text-text-tertiary">Sign in to get back to your console.</p>
        </div>
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{ADMIN.initials}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium">{ADMIN.name}</p>
            <p className="truncate text-xs text-muted-foreground">{ADMIN.email}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Button onClick={() => navigate('/home')}><LogIn className="size-4" />Sign in</Button>
          <Button variant="outline" onClick={() => restart()}>
            Sign in as a first-time admin (Option {variant.toUpperCase()})
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Prototype: no password needed. The first-time choice starts a brand-new tenant and replays onboarding.</p>
      </Card>
    </OnboardingFrame>
  )
}
