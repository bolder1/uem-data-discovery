// The prototype's own sign-in (owner, 21 Dec 2026). The email picks the role; the Designer role asks for the
// passphrase. Not the product's signed-out screen, which stays an onboarding page (SignedOut.tsx).
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { OnboardingFrame } from '@/components/onboarding/parts'
import { logAttempt, needsLock, passphraseMatches, roleForEmail, signIn } from '@/lib/roles'

/** true = the step's own refusal; 'storage' = the browser blocks storage, so no sign-in can stick. */
type Problem = boolean | 'storage'
const STORAGE = 'Sign-in needs browser storage. Allow it for this site.'

function Field({ id, label, error, ...input }: { id: string; label: string; error?: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...input} />
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function EmailStep({ error, onSubmit }: { error?: Problem; onSubmit: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(email) }
  return (
    <form onSubmit={submit} className="space-y-6">
      <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Sign in</h1>
      <Field id="sign-in-email" label="Work email" type="email" autoComplete="email" autoFocus required
        value={email} onChange={(e) => setEmail(e.target.value)} error={error === 'storage' ? STORAGE : error ? 'This email has no access.' : undefined} />
      <Button type="submit" className="w-full">Continue</Button>
    </form>
  )
}

export function PassphraseStep({ email, error, onSubmit, onBack }: {
  email: string; error?: Problem; onSubmit: (phrase: string) => void; onBack: () => void
}) {
  const [phrase, setPhrase] = useState('')
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(phrase) }
  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight idp:font-bold">Designer access</h1>
        <p className="truncate text-sm text-muted-foreground idp:text-text-tertiary">{email}</p>
      </div>
      <Field id="sign-in-passphrase" label="Passphrase" type="password" autoComplete="current-password" autoFocus required
        value={phrase} onChange={(e) => setPhrase(e.target.value)} error={error === 'storage' ? STORAGE : error ? 'Wrong passphrase.' : undefined} />
      <div className="flex flex-col gap-2">
        <Button type="submit">Unlock</Button>
        <Button type="button" variant="ghost" onClick={onBack}>Use another email</Button>
      </div>
    </form>
  )
}

export function SignIn() {
  const [email, setEmail] = useState<string | null>(null)
  const [error, setError] = useState<Problem>(false)

  const takeEmail = (typed: string) => {
    const role = roleForEmail(typed)
    if (!role) {
      logAttempt({ email: typed.trim().toLowerCase(), passed: false })
      setError(true)
      return
    }
    if (needsLock(null, role)) { setEmail(typed.trim().toLowerCase()); setError(false); return }
    if (!signIn(typed, role)) setError('storage')
  }

  const takePhrase = (phrase: string) => {
    if (!email) return
    const passed = passphraseMatches(phrase)
    logAttempt({ email, passed })
    if (!passed) setError(true)
    else if (!signIn(email, 'designer')) setError('storage')
  }

  return (
    <OnboardingFrame>
      <Card className="mx-auto w-full max-w-sm gap-6 p-6">
        {email
          ? <PassphraseStep email={email} error={error} onSubmit={takePhrase} onBack={() => { setEmail(null); setError(false) }} />
          : <EmailStep error={error} onSubmit={takeEmail} />}
      </Card>
    </OnboardingFrame>
  )
}
