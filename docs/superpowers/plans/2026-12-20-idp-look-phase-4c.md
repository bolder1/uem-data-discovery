# IDP Look Phase 4c: Enroll devices. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, Enroll devices (`/devices/enroll`) reads as an IDP page:
- IDP line tabs for the platforms;
- Stepper-style step discs;
- a notice Callout when a platform's prerequisite is missing;
- Home-style rows for "Recently enrolled";
- the shared request rows restyled, which Guided setup picks up too.

**Architecture:**
- `Enrollment.tsx` changes by `idp:` classes, plus small `useIsIdp()` branches where an element is swapped (the prerequisite row, the two banners, the dialog warning).
- `components/onboarding/parts.tsx` (`RequestRow`, `SimulateButton`) changes by `idp:` classes, plus one `useIsIdp()` read for the button variants.
- The Current markup stays byte-identical.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md`:
- §7: the "Enroll devices" row ("IDP platform list and steps; Callout for missing prerequisites").
- §8: Phase 4 order (Create policy was done in 3b; Enroll is next).
- §6: Callout, tabs.

## Owner decisions (20 Dec 2026)

- **Platforms: IDP line tabs.**
  - Keep the logo tabs, restyled like the IDP line Tabs.
  - The amber "Setup needed" dot stays.
  - The steps stay directly under the tabs.
- **Missing prerequisite: a Callout replaces the steps.**
  - Tone: notice.
  - Title: `Finish “{step}” first`.
  - Body: `{Platform} can’t enroll until then.`
  - The "Set it up" button goes inside the Callout.
- **The shared request rows and the "Prototype:" button get the IDP look now.** Guided setup follows, since it uses the same parts.
- **"Recently enrolled" stays a short list,** styled like Home's Recent activity rows from 4a.

## Decisions made while planning (the owner can overrule them in review)

- **One solid button per view.**
  - Under IDP the request row's **Approve** is the outline (white secondary) button and **Reject** is ghost.
  - The page's solid button stays "Download .msi" until the agent is downloaded, or "Set it up" while a platform is blocked.
- **Step discs match the Create policy Stepper (3b):**
  - 24px, grey-500 with white 13px numbers;
  - brand with a 12px check when done.
- **Banners:**
  - The welcome banner (`?from=welcome`) becomes an info Callout with its dismiss button.
  - "Invite sent" becomes a neutral Callout that keeps the AuditStamp.
  - The dialog's "link won't work" line becomes a notice Callout.

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and gray. Amber only as the notice tint and the setup dot. Red only for failure text. One solid blue button per view.
- **Wording:** sentence case; buttons are verbs; no "AI". Existing Current copy is unchanged.
- **Edit files with Python, keeping line endings:** `PYTHONUTF8=1`, `newline=''`. Always `cd` to the worktree's absolute path. After test runs, `git checkout -- src`.

## Review Focus

1. **One solid button per view, under IDP:**
   - Enroll on a new tenant with 2 pending requests: only "Download .msi" is solid (or nothing, once downloaded).
   - A blocked platform: only "Set it up".
   - Guided setup's request step has no solid Approve.
2. **The platform tabs still work as tabs:**
   - `role="tab"` and `aria-selected` are kept, and the setup dot keeps `aria-label="Setup needed"`.
   - The chosen tab under IDP has brand text and underline; the others are tertiary and turn foreground on hover.
3. **Blocked to unblocked:**
   - `?platform=android` shows the Callout with no steps.
   - Switching to Windows shows the three steps again.
   - The Callout's "Set it up" goes to `/getting-started`.
4. **Current identity:**
   - Enroll on all five platforms, both tenants, and with `?from=welcome`.
   - Guided setup, both tenants, because of the shared parts.
5. **New tenant:** "Prototype: a PC enters the key" adds a pending row. Approve and Reject still work from the outline and ghost buttons.

---

### Task 0: Base

- [ ] Record base `de19dcc` (the revamp branch after 4b) in the ledger. Pre-flight: no shared interfaces beyond `IDP_PILL`/`Callout`, which exist.

### Task 1: Pin the Current markup

**Files:**
- Create: `src/pages/devices/Enrollment.test.tsx`
- Create: `src/components/onboarding/parts.test.tsx` (if absent; otherwise add to it)

- [ ] **Enrollment pins.** Use the 4b mock pattern:
  - `vi.hoisted` env;
  - `useIsIdp` and `useEmptyTenant` mocks;
  - the react `useSyncExternalStore` shim (the stores have no server snapshot);
  - render in a `MemoryRouter`, through `currentMarkup` with the radix id normalised.

  Snapshots:
  - `?platform=windows`
  - `?platform=macos`
  - `?platform=android` (blocked)
  - `?platform=windows&from=welcome`
  - `?platform=windows` on the new tenant
- [ ] **parts pins.** `RequestRow` with one pending and one approved request, and `SimulateButton`. Mock `useIsIdp`.
- [ ] Run them twice (stable), then commit: `Pin Enroll devices' and the request rows' Current markup`.

### Task 2: Shared request rows and the Prototype button

**Files:**
- Modify: `src/components/onboarding/parts.tsx`
- Test: `src/components/onboarding/parts.test.tsx`

- [ ] **Failing IDP tests:**
  - RequestRow row has `idp:min-h-13 idp:py-2`.
  - The meta lines have `idp:text-[13px] idp:text-text-tertiary`.
  - A pending row renders Approve with the outline variant (`data-variant="outline"`) and Reject with ghost, and no element has `data-variant="default"`.
  - SimulateButton has `idp:rounded-md`.
  - The Current pins stay green.
- [ ] **Implement:**
  - `RequestRow` reads `useIsIdp()` for the two variants and adds the `idp:` classes.
  - `SimulateButton` gets `idp:rounded-md idp:text-[13px]`.
- [ ] Run, then commit: `Request rows under IDP: 52px rows, quiet meta, outline Approve and ghost Reject`.

### Task 3: Platform tabs, step discs, prerequisite Callout

**Files:**
- Modify: `src/pages/devices/Enrollment.tsx`
- Test: `src/pages/devices/Enrollment.test.tsx`

- [ ] **Failing IDP tests:**
  - The tablist has `idp:border-border-subtle`.
  - The selected tab has `idp:text-primary`; the others have `idp:text-text-tertiary`.
  - The step disc has `idp:size-6 idp:bg-gray-500 idp:text-white idp:text-[13px]`.
  - `?platform=android` under IDP renders the Callout (`bg-warning-50`) with the title `Finish “Bind Android Enterprise” first`, the body `Android can’t enroll until then.` and a `/getting-started` link, and no `<ol`.
  - The Current pins stay green.
- [ ] **Implement:**
  - `idp:` classes on the tab buttons and the tablist.
  - `StepCard` discs follow the Stepper classes; the detail line gets `idp:text-text-tertiary`.
  - The blocked branch is `idp ? <div className="p-5"><Callout tone="notice" title=…>body + Set it up</Callout></div> : (today's row)`.
- [ ] Run, then commit: `Enroll devices under IDP: line tabs, Stepper discs, Callout for a missing prerequisite`.

### Task 4: Banners, lists, dialog warning

**Files:**
- Modify: `src/pages/devices/Enrollment.tsx`
- Test: `src/pages/devices/Enrollment.test.tsx`

- [ ] **Failing IDP tests:**
  - `?from=welcome` under IDP renders an info Callout (`bg-primary/5`) with "You’re set." and a Dismiss button.
  - The Recently enrolled rows have `idp:min-h-13 idp:py-1.5` and the list `idp:divide-border-subtle`.
  - The row meta has `idp:text-[13px] idp:text-text-tertiary`.
  - The new tenant's Requests header has the same `idp:` title classes as Recently enrolled.
- [ ] **Implement:**
  - Welcome and Invite-sent banners get `idp ?` branches to Callout (info / neutral). The Invite-sent Callout keeps `AuditStamp`.
  - The list rows get `idp:` classes.
  - The dialog's blocked line becomes `idp ? <Callout tone="notice">… : today's <p>`.
- [ ] Run, then commit: `Enroll devices under IDP: Callout banners, Home-style rows, dialog notice`.

### Task 5: Browser proof, gate, final review

- [ ] **Browser identity, Current look:** compare computed styles against base `de19dcc` on:
  - `/devices/enroll` with platform `windows|macos|ios|android|linux`;
  - `/devices/enroll?from=welcome`;
  - Guided setup;
  - each on both tenants.

  Expected: 0 differences.
- [ ] **IDP checks:** every Review Focus item, with screenshots. Restore localStorage afterwards (`uem-look`=current, tenant sample).
- [ ] **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`, then `git checkout -- src`.
- [ ] **Final review:** review package plus a fresh Opus reviewer, given the Review Focus and the ledger rulings. One test-first fix pass. List the rulings and deferred minors. Merge only when the owner says so.
