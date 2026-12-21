# Roles at sign-in: Designer and Developer — design

## Why

Developers are building the first-time onboarding. The owner wants them to see only that part of
the prototype, so they aren't pulled into (or reviewing) the rest of the concept. The owner keeps the
full prototype behind a lock. This copies the role pattern the owner already runs in the IdP Policy
Engine prototype (`C:\New folder\IDP Policy Engine\src\brand\lines.ts`, `SignIn.tsx`, `DesignLock.tsx`).

## Goals

- A sign-in screen in front of the whole app. The email picks the role.
- **Designer**: locked behind a passphrase; sees everything exactly as today.
- **Developer**: no password; sees only onboarding, Welcome through enrollment.
- A designer can preview the Developer view and come back without signing in again.

## Non-goals

- Real security. One public bundle carries every page; the lock keeps people out of the way, not out
  by force (same as IdP, which says so in `lines.ts`).
- More than two roles. No tester role now.
- Changing any onboarding screen's design.

## Anti-goals

- A developer stumbling onto a non-onboarding page through a link, the home redirect, the search, a
  notification or a "View all" link, and seeing the wider concept.
- Today's Designer experience changing in any way after sign-in.

## Approaches considered

1. **One app, role chosen at sign-in (picked).** Email decides the role; Designer asks for a
   passphrase; Developer gets a trimmed sidebar and a route guard. One site, one codebase, the pattern
   developers already know from IdP. Cost: hidden pages still ship in the bundle.
2. **A separate developer build/site.** Only onboarding code ships. Cost: two sites to keep in sync,
   shared fixes drift.
3. **A `/dev` link, no sign-in.** Cheapest. Cost: nothing is locked; anyone deletes `/dev`. Misses
   "locked".

The owner picked 1 (21 Dec 2026).

## What each role sees

### Sign-in screen (new, full screen, outside the app shell)

- Email field and a Continue button. Seed emails: `design@prototype.test` → Designer,
  `dev@prototype.test` → Developer. Any other email is refused with a plain error.
- Designer email → passphrase step. The passphrase is the same one the IdP prototype uses for Design
  (owner, 21 Dec 2026; plain text in code, as there, at `IDP Policy Engine/src/brand/lines.ts`). Wrong passphrase: error, stay. Every attempt (email, role, ok or
  not, time) is written to an access log in this browser, as in IdP.
- Signing in, switching role and signing out all reload, so the role is read once at load and can be a
  plain constant everywhere it is read.
- The existing `signed-out` page is the product's own signed-out screen and stays as it is (its
  "Sign in" goes to `/home`, which the gate sends a developer on to Getting started). *(Plan ruling,
  21 Dec 2026: changing it would change the Designer's view.)*

### Developer (owner, 21 Dec 2026: "Welcome to enrollment")

Allowed pages, in both the Proposed and Current consoles where they exist:

- `/welcome`, `/welcome/setup` (Option A and Option B flows), `/signed-out`
- `/getting-started` and its setup panels
- `/devices/enroll` (Enrollment)
- `/devices` (the device list). With tenant data fixed to empty it always shows its new-tenant state,
  where Option B's pending request and first approval happen. `/devices/:id` and the device activity
  page stay out. *(Designer's call; cost if wrong: an approved device can't be opened.)*

Rules:

- Any other route redirects to `/getting-started`. That includes the exits at the end of onboarding
  ("Create policy from template", "Go to dashboard", "Skip all", "I'll do this later"): they land on
  Getting started (owner, 21 Dec 2026). The Policies wizard and the dashboard stay hidden. The root redirect lands there too, or on
  `/welcome` while the welcome is still to do.
- The sidebar lists only the allowed pages. Header search, notifications and any in-page link to a
  page outside the list are hidden or inert.
- Look is fixed to **IDP** (owner, 21 Dec 2026). Sidebar colour stays at its default.
- Tenant data is fixed to **empty**, and navigation to **Proposed**, so onboarding always runs.
  *(Designer's call; cost if wrong: developers can't see onboarding against the sample tenant.)*
- The prototype settings panel shows only the **Onboarding** section (Flow: Option A / Option B, and
  Welcome picture) plus a **Start over** button that resets onboarding state. Look, header and the
  rest are hidden. *(Designer's call.)*
- Account menu (the existing `AccountMenu`): who is signed in, and **Sign out of prototype**, which
  clears the role and goes to the sign-in screen. The existing demo "Sign out" (to `/signed-out`)
  stays as it is. No role switch. *(Designer's call: two different exits, so today's demo sign-out
  is untouched.)*

### Designer

- Everything as today, unchanged after sign-in.
- The existing account menu gains **Roles** and **Sign out of prototype**; its demo "Sign out" is
  unchanged. **Roles**: open the Developer view, or come back to Designer. Coming back from
  Developer to Designer does not re-ask the passphrase while the designer is the one signed in
  (as `needsLock` in IdP).
- An **Access log** page/panel lists the sign-in attempts.

## Constraints

- Follow `CLAUDE.md` and `DESIGN.md` of this repo: reuse `src/components/ui/*` and `common/*`;
  one solid button per view; sentence case; "sign in", never "log in".
- Today's (Current) look must stay byte-identical for a Designer after sign-in; existing pins must
  pass unchanged.
- The gate stays at: tsc 0, lint warnings 31 (`npm run lint`, today's count on 4eb9b35), all tests pass, build passes. Then check in the browser.
- localStorage keys for role, email and log are new keys; restore any shared keys changed in checks.

## Left to the builder

- File layout (a `src/lib/roles.ts` for the pure rules, a sign-in page, a lock step, a guard
  component), and how the guard wraps both shells.
- How the allowed list maps onto Proposed (`/p/...`) and Current paths.
- Exact copy of errors and labels, within the copy rules.
- The access log's presentation.
