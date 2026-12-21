# Roles at sign-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A sign-in screen in front of the prototype: a locked Designer role that sees everything as today, and a Developer role that sees only onboarding (Welcome through enrollment).

**Architecture:** One pure module, `src/lib/roles.ts`, holds the rules (email → role, lock, allowed paths, where a path redirects) and reads the role once at load, as the IdP prototype's `lines.ts` does; signing in, switching and signing out reload. `designVariant.ts` pins Navigation, Look and Tenant data for a Developer. A `RoleGate` inside `PrototypeLayer` redirects every route; the developer's chrome (sidebar, top bar, account menu, settings panel) reads the same constant.

**Tech Stack:** React 19, react-router 7, TypeScript, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-21-roles-sign-in-design.md`. Reference: `C:/New folder/IDP Policy Engine/src/brand/lines.ts`, `SignIn.tsx`, `DesignLock.tsx`, `AccessLog.tsx` (read, never copy wholesale).

## Global Constraints

- Seed emails: `design@prototype.test` → designer, `dev@prototype.test` → developer. Any other email is refused.
- Designer passphrase: the IdP prototype's (`DESIGN_PASSPHRASE` in its `lines.ts`), exact match, case sensitive, plain text in code.
- Developer pins: Navigation `proposed`, Look `idp`, Tenant data `empty`. Sidebar colour stays default.
- Developer allowed paths: `/welcome`, `/welcome/setup`, `/signed-out`, `/getting-started`, `/devices`, `/devices/enroll`. Everything else, `/p/*` included, redirects to `/getting-started`.
- localStorage keys (new): `uem-role`, `uem-role-email`, `uem-role-log`.
- With no role stored, every existing component renders exactly as today: all existing pins pass unchanged.
- One solid button per view; sentence case; "sign in", never "log in"; tables left-aligned, action column centred.
- Gate: `npx tsc -p tsconfig.app.json --noEmit` → 0; `npm run lint` → 31 warnings (`grep -c "^src/.*warning"`) and no read errors; `npx vitest run` → all pass; `npm run build` → 0. Write every file as UTF-8.
- Never commit `docs/research/`.

## Review Focus

1. Router paths match case-insensitively, so `/DEVICES/Enroll/` renders Enrollment: the allowed-path check must lower-case and drop a trailing slash (test in Task 1).
2. A developer opening a deep link (`/devices/abc`, `/p/portal`, `/home`, `/policies/new?template=x`) lands on Getting started, not a blank screen or a loop (tests in Task 1).
3. An email typed as ` Dev@Prototype.TEST ` signs in as developer (test in Task 1).
4. A developer whose browser holds a designer's `uem-look=current` or `uem-tenant-data=sample` still sees IDP and an empty tenant: pins win over storage (test in Task 2).
5. Storage that throws (private window) never crashes the app: reads return null and the sign-in screen shows (test in Task 1).

---

### Task 1: The role rules

**Files:**
- Create: `src/lib/roles.ts`
- Test: `src/lib/roles.test.ts`

**Interfaces:**
- Produces:
  - `type Role = 'designer' | 'developer'`; `ROLE_NAMES: Record<Role, string>` = `{ designer: 'Designer', developer: 'Developer' }`
  - `SEED_EMAILS: Record<string, Role>`
  - `roleForEmail(email: string): Role | null`
  - `rolesFor(home: Role): Role[]` (designer → `['designer','developer']`, developer → `['developer']`)
  - `needsLock(home: Role | null, to: Role): boolean` (`to === 'designer' && home !== 'designer'`)
  - `resolveRole(home: Role | null, stored: Role | null): Role | null`
  - `DEV_PATHS: readonly string[]`; `isDevPath(pathname: string): boolean`
  - `gateRedirect(role: Role | null, pathname: string): string | null`
  - `HOME_ROLE: Role | null`, `ROLE: Role | null`, `ROLE_EMAIL: string` (read once at load)
  - `signIn(email: string, role: Role): void`, `switchRole(role: Role): void`, `signOut(): void` (each writes, then `location.reload()`)
  - `passphraseMatches(phrase: string): boolean`
  - `type Attempt = { at: number; email: string; passed: boolean }`; `readLog(): Attempt[]`; `logAttempt(a: Omit<Attempt, 'at'>): void` (newest first, keep 200)

- [ ] **Step 1: Write the failing tests**

```ts
describe('roleForEmail', () => {
  it('maps the seed emails', () => {
    expect(roleForEmail('design@prototype.test')).toBe('designer')
    expect(roleForEmail('dev@prototype.test')).toBe('developer')
  })
  it('trims and ignores case', () => expect(roleForEmail('  Dev@Prototype.TEST ')).toBe('developer'))
  it('refuses others', () => expect(roleForEmail('someone@else.com')).toBeNull())
})
describe('lock and resolve', () => {
  it('locks designer unless a designer signed in', () => {
    expect(needsLock(null, 'designer')).toBe(true)
    expect(needsLock('designer', 'designer')).toBe(false)
    expect(needsLock(null, 'developer')).toBe(false)
  })
  it('keeps a stored view only when allowed', () => {
    expect(resolveRole('designer', 'developer')).toBe('developer')
    expect(resolveRole('developer', 'designer')).toBe('developer')
    expect(resolveRole(null, 'designer')).toBeNull()
  })
})
describe('isDevPath', () => {
  it.each(['/welcome', '/welcome/setup', '/signed-out', '/getting-started', '/devices', '/devices/enroll', '/DEVICES/Enroll/'])('allows %s', (p) => expect(isDevPath(p)).toBe(true))
  it.each(['/', '/home', '/devices/abc', '/devices/activity', '/p', '/p/getting-started', '/policies/new', '/welcome/other'])('refuses %s', (p) => expect(isDevPath(p)).toBe(false))
})
describe('gateRedirect', () => {
  it('sends anyone signed out to sign-in', () => expect(gateRedirect(null, '/home')).toBe('/sign-in'))
  it('lets the signed-out see sign-in', () => expect(gateRedirect(null, '/sign-in')).toBeNull())
  it('moves a signed-in user off sign-in', () => {
    expect(gateRedirect('designer', '/sign-in')).toBe('/')
    expect(gateRedirect('developer', '/sign-in')).toBe('/getting-started')
  })
  it('keeps a developer inside onboarding', () => {
    for (const p of ['/', '/home', '/devices/abc', '/p/portal', '/policies/new']) expect(gateRedirect('developer', p)).toBe('/getting-started')
    expect(gateRedirect('developer', '/devices/enroll')).toBeNull()
  })
  it('never redirects a designer', () => expect(gateRedirect('designer', '/policies/new')).toBeNull())
})
describe('storage', () => {
  it('logs attempts newest first, capped at 200', () => { /* stub localStorage with a Map via vi.stubGlobal; log 201; expect length 200 and [0].email the last one logged */ })
  it('reads null when storage throws', () => { /* stubGlobal localStorage whose getItem throws; expect readLog() to equal [] */ })
  it('signIn writes email and role, then reloads', () => { /* stub location.reload = vi.fn(); signIn(' Dev@prototype.test', 'developer'); expect uem-role-email 'dev@prototype.test', uem-role 'developer', reload called */ })
})
it('checks the passphrase exactly', () => {
  expect(passphraseMatches('Forgotpass@1')).toBe(true)
  expect(passphraseMatches('forgotpass@1')).toBe(false)
})
```

Fill the three `storage` bodies as their comments say.

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/lib/roles.test.ts` → cannot resolve `./roles`.

- [ ] **Step 3: Implement `src/lib/roles.ts`.** Mirror IdP `lines.ts`: guarded `read`/`write`, constants computed at module load from `uem-role-email` and `uem-role`. `isDevPath` lower-cases and strips one trailing slash (not from `/`). File header comment states this is a prototype lock, not security.

- [ ] **Step 4: Run, expect PASS.**

- [ ] **Step 5: Commit** — `git add src/lib/roles.ts src/lib/roles.test.ts && git commit -m "Roles: sign-in rules for Designer and Developer"`

### Task 2: Developer pins

**Files:**
- Modify: `src/lib/designVariant.ts`
- Test: `src/lib/designVariant.test.ts` (create)

**Interfaces:**
- Consumes: `Role`, `ROLE` (Task 1)
- Produces: `pinsFor(role: Role | null): Partial<Record<string, string>>`; `readStored<T extends string>(raw: string | null, allowed: readonly T[], fallback: T, pinned?: string): T`

- [ ] **Step 1: Failing tests**

```ts
it('pins nothing without a role or for a designer', () => {
  expect(pinsFor(null)).toEqual({})
  expect(pinsFor('designer')).toEqual({})
})
it('pins a developer to proposed, idp and empty', () =>
  expect(pinsFor('developer')).toEqual({ 'uem-nav-design': 'proposed', 'uem-look': 'idp', 'uem-tenant-data': 'empty' }))
it('a pin wins over storage', () => expect(readStored('current', looks, 'current', 'idp')).toBe('idp'))
it('storage still works unpinned', () => {
  expect(readStored('idp', looks, 'current')).toBe('idp')
  expect(readStored('bogus', looks, 'current')).toBe('current')
})
```

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** `useStored` gets the pin from `pinsFor(ROLE)[key]` (computed once); its getter uses `readStored`; its setter is a no-op while pinned.
- [ ] **Step 4: Run this file and the whole suite, expect PASS** (no role in node → no existing snapshot changes).
- [ ] **Step 5: Commit** — "Roles: a Developer's navigation, look and data are pinned"

### Task 3: The gate and the sign-in screen

**Files:**
- Create: `src/pages/signIn/SignIn.tsx`, `src/components/prototype/RoleGate.tsx`
- Modify: `src/App.tsx` (route `{ path: 'sign-in', element: <SignIn /> }` next to `welcome`), `src/components/prototype/PrototypePanel.tsx` (`PrototypeLayer` renders `<RoleGate>` around `<Outlet />`)
- Test: `src/pages/signIn/SignIn.test.tsx`, `src/components/prototype/RoleGate.test.tsx`

**Interfaces:**
- Consumes: `gateRedirect`, `ROLE`, `roleForEmail`, `needsLock`, `passphraseMatches`, `logAttempt`, `signIn` (Task 1)
- Produces: `RoleGate({ children })`; `SignIn()` (page), `EmailStep({ error?: boolean, onSubmit })`, `PassphraseStep({ email: string, error?: boolean, onSubmit, onBack })`

Copy (fixed): email step h1 "Sign in", field label "Work email", button "Continue", error "This email has no access.". Passphrase step h1 "Designer access", label "Passphrase" (type password), button "Unlock", error "Wrong passphrase.", ghost button "Use another email". Full screen, centred card, outside the app shell, no sidebar.

Behaviour: developer email → `signIn(email,'developer')`. Designer email → passphrase step. Every passphrase try is logged (`{ email, passed }`); a pass calls `signIn(email,'designer')`. A refused email is logged too (`passed: false`).

- [ ] **Step 1: Failing tests**

```ts
// RoleGate.test.tsx: mock '@/lib/roles' ROLE via vi.hoisted env; render inside MemoryRouter at a path; Navigate renders nothing, so assert on children presence
it('shows children when no redirect', /* env.role='designer', path '/home' → markup contains child text */)
it('hides children for a developer off the allowed list', /* env.role='developer', path '/home' → child text absent */)
it('hides children for no role', /* env.role=null, path '/home' → absent */)
// SignIn.test.tsx
it('email step has one solid button and the copy', () => {
  const h = render(<EmailStep onSubmit={() => {}} />)
  expect(h).toContain('Sign in'); expect(h).toContain('Work email'); expect(solids(h)).toBe(1)
  expect(h).not.toMatch(/log ?in/i)
})
it('email step shows the refusal', () => expect(render(<EmailStep error onSubmit={() => {}} />)).toContain('This email has no access.'))
it('passphrase step', () => {
  const h = render(<PassphraseStep email="design@prototype.test" error onSubmit={() => {}} onBack={() => {}} />)
  expect(h).toContain('Designer access'); expect(h).toContain('type="password"'); expect(h).toContain('Wrong passphrase.'); expect(solids(h)).toBe(1)
})
```

`solids` as in the 4h tests (`data-variant="default"` count).

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** `RoleGate` uses `useLocation().pathname`; when `gateRedirect` returns a path render `<Navigate to={path} replace />`, else children.
- [ ] **Step 4: Run, expect PASS; run whole suite.**
- [ ] **Step 5: Commit** — "Roles: sign-in screen and the route gate"

### Task 4: The Developer's chrome

**Files:**
- Modify: `src/components/layout/ProposedNav.tsx`, `src/components/layout/Topbar.tsx`, `src/components/prototype/PrototypePanel.tsx`
- Test: `src/components/layout/ProposedNav.test.tsx` (create or extend), `src/components/prototype/PrototypePanel.test.tsx` (create or extend)

**Interfaces:**
- Consumes: `ROLE`, `isDevPath` (Task 1); `useRestartOnboarding` (existing)
- Produces: `devNav(groups: NavGroup[]): NavGroup[]` in `ProposedNav.tsx` is NOT exported from the component file — put it in `src/components/layout/devNav.ts` to keep lint at 31.

Rules:
- Sidebar (developer): keep only links where `isDevPath(to)`; drop groups left empty. Result: Devices (All devices, Enrollment) and Settings (Getting started). Home is dropped.
- Top bar (developer): no search field, no notifications bell. Account menu stays.
- Settings panel (developer): only the "Onboarding" section (Flow, Welcome picture) and a "Start over" outline button calling `useRestartOnboarding()()`. The "Product" section is not rendered.

- [ ] **Step 1: Failing tests**

```ts
it('devNav keeps only onboarding links', () => {
  const g = devNav([...proposedNav, settingsGroup])
  expect(g.flatMap((x) => [x.to, ...(x.children ?? []).map((c) => c.to)]).filter(Boolean)).toEqual(['/devices', '/devices/enroll', '/getting-started'])
})
// with env.role='developer' mocked:
it('panel shows only onboarding controls and Start over', /* markup contains 'Flow' and 'Start over', not 'Navigation' or 'Tenant data' */)
it('top bar has no search or bell for a developer', /* not contain 'Search data sources' nor aria-label="Notifications" */)
// with env.role=null: existing markup unchanged (existing pins cover it)
```

`devNav` takes the real nav arrays: export `proposedNav` and `settingsGroup` data from a non-component module if needed (move them to `src/components/layout/proposedNavData.ts`), so the test needs no fixture copy.

- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement.** **Step 4: PASS + whole suite.**
- [ ] **Step 5: Commit** — "Roles: a Developer sees only onboarding in the sidebar, top bar and settings"

### Task 5: Account menu, role switch and access log

**Files:**
- Modify: `src/components/layout/AccountMenu.tsx`
- Create: `src/components/prototype/AccessLog.tsx`
- Test: `src/components/layout/AccountMenu.test.tsx`, `src/components/prototype/AccessLog.test.tsx`

**Interfaces:**
- Consumes: `ROLE`, `HOME_ROLE`, `ROLE_EMAIL`, `ROLE_NAMES`, `rolesFor`, `switchRole`, `signOut`, `readLog` (Task 1)
- Produces: `AccessLogDialog({ open, onOpenChange })`, `AccessLogTable({ log: Attempt[] })`

Menu rules (only when a role is set; with none the menu is exactly today's):
- Signed-in email shown in the label area.
- Designer home: a "View as" group with one item per `rolesFor(HOME_ROLE)` (the current one checked) → `switchRole`; an "Access log" item opening the dialog.
- Both: "Sign out of prototype" → `signOut()`, placed after the existing demo "Sign out", which is unchanged.

Access log: dialog title "Access log"; table columns When, Email, Result ("Passed" / "Refused", Refused in destructive text); left-aligned; empty state "No sign-in attempts yet." (`EmptyState compact`).

- [ ] **Step 1: Failing tests**

```ts
it('table lists attempts newest first with results', () => {
  const h = render(<AccessLogTable log={[{ at: 2, email: 'b@x', passed: false }, { at: 1, email: 'a@x', passed: true }]} />)
  expect(h.indexOf('b@x')).toBeLessThan(h.indexOf('a@x')); expect(h).toContain('Refused'); expect(h).toContain('Passed')
  expect(h).not.toContain('text-right')
})
it('empty log', () => expect(render(<AccessLogTable log={[]} />)).toContain('No sign-in attempts yet.'))
```

Menu items render inside a Radix portal and are not in static markup: check them in the browser (Task 6), and note that as a ruling.

- [ ] **Step 2: FAIL. Step 3: Implement. Step 4: PASS + whole suite.**
- [ ] **Step 5: Commit** — "Roles: view-as switch, sign out of prototype, access log"

### Task 6: Gate and browser check

- [ ] **Step 1: Run the gate** (Global Constraints). Expected: tsc 0, lint 31 and no read errors, all tests pass, build 0.
- [ ] **Step 2: Browser, in a tab you open** (save and restore every `uem-*` key you change):
  1. Clear `uem-role*` → any URL lands on `/sign-in`. `someone@x.com` → "This email has no access.".
  2. `design@prototype.test` → passphrase; wrong → "Wrong passphrase."; right → today's app, identical to before (Current look sample tenant: compare 16 computed props on Home, Devices, Getting started against `main` with no role → 0 differences).
  3. Account menu → View as Developer → reload into developer: sidebar shows All devices, Enrollment, Getting started only; no search or bell; IDP look; empty tenant; Welcome runs; Option A and B both reach approval; `/home`, `/devices/x`, `/p/portal` and "Go to dashboard" land on Getting started; settings panel shows only Flow, Welcome picture, Start over.
  4. View as Designer from developer returns without the passphrase. Access log lists the attempts. Sign out of prototype → `/sign-in`.
  5. `dev@prototype.test` signs straight in; its account menu has no View as.
- [ ] **Step 3: Commit any fixes** with their tests.
