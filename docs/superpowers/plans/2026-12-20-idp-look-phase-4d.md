# IDP Look Phase 4d: Onboarding. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the first-run screens read as IDP pages, with one solid button per step:
- Welcome (`/welcome`), with its four questions and the product picture beside them;
- Guided setup (`/welcome/setup`, Option A), five steps;
- Signed out (`/signed-out`), through the shared frame.

**Architecture:**
- Changes are `idp:` classes on the screens and on the shared onboarding parts (`OnboardingFrame`, `ChoiceTile`, `TokenKey`) and the default picture (`ProductShowcase`).
- A `useIsIdp()` branch is used only where a button's variant changes (Guided setup's first step).
- The Current markup stays byte-identical.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, motion, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md`:
- §7: the Onboarding row ("IDP type and controls; one solid button per step").
- §8: Phase 4 order.
- The precondition that the onboarding work is committed is met (`8b346db`; nothing in the onboarding folders is uncommitted).

## Owner decisions (20 Dec 2026)

- **Guided setup, step 1:**
  - Before the download, Continue is the outline button (still disabled) and Download is the one solid button.
  - After the download, Download is outline ("Download again") and Continue becomes solid.
- **Answer tiles:** the chosen tile has an IDP selected look: brand border and brand-50 fill, with no double ring. The checkbox and radio marks are unchanged.
- **Done screen:** the large check **stays green**. This is an owner exception to "brand and gray" for the first-device success moment.
- **Picture panel:** the default product showcase's mock window is redrawn in the IDP table style:
  - 13px header on a muted fill, subtle hairlines, IDP row height and a rounded-xl window;
  - status stays dot + label.

## Decisions made while planning (the owner can overrule them in review)

- **Headings:**
  - Guided setup and Signed out h1s take the IDP page-title weight (`idp:font-bold`); their descriptions are `idp:text-text-tertiary`.
  - Welcome's question title keeps its 24px size and takes `idp:font-bold`.
- **Numbered lists** in Guided setup use the same Stepper discs as Enroll (4c).
- **Starter-policy choices** ("While you wait") use the same IDP selected look as the answer tiles.
- **The frame's header** is 52px under IDP (`idp:h-13`), like the shell's top bar, with a subtle bottom hairline.
- **Only the default picture (`showcase`) is restyled.** The other picture variants are kept for review in the Prototype panel (ink, enterprise, flat, tiles, map). They are drawings and stay as they are.

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and gray. Amber only for notices and the waiting dot. Red only for failure text. The done check's green is the one exception (owner decision). One solid blue button per view.
- **Wording:** sentence case; buttons are verbs; no "AI". The copy is unchanged.
- **Edit files with Python, keeping line endings:** `PYTHONUTF8=1`, `newline=''`. Always `cd` to the worktree's absolute path. After test runs, `git checkout -- src` (in this worktree only).

## Review Focus

1. **One solid button per step, under IDP:**
   - Guided setup step 1, before and after the download.
   - Steps 2–5: one each, or none on step 4 (Approve, ruled in 4c).
   - Welcome: Continue / Start setup / Go to my console only.
   - Signed out: Sign in only.
2. **Answer tiles stay accessible:**
   - `role="checkbox"` or `role="radio"` and `aria-checked` are kept.
   - The chosen state is visible without the ring.
   - Keyboard focus is visible under IDP.
3. **Current identity:**
   - Welcome: question 1 on both onboarding options, plus a ticked tile.
   - Guided setup: every step.
   - Signed out.
   - The showcase window.
4. **The showcase still cycles every 5 s,** pauses on hover and focus, never auto-advances under reduced motion, and its dots still pick a slide.
5. **Colour:** the green done check is the only green, and the waiting dot stays amber.

---

### Task 0: Base

- [ ] Record base `1af09d5` (the revamp branch after 4c) and plan commit in the ledger. Pre-flight: Tasks 2–4 consume `IDP_FOCUS` and the 4c disc classes, which exist.

### Task 1: Pin the Current markup

**Files:**
- Create: `src/pages/onboarding/Onboarding.test.tsx`
- Create: `src/components/onboarding/ProductShowcase.test.tsx`
- Modify: `src/components/onboarding/parts.test.tsx`

- [ ] **Shared parts pins:**
  - `ChoiceTile`: multi off, multi on, single on, stacked.
  - `TokenKey`.
  - `OnboardingFrame` with an aside.
- [ ] **Onboarding pins.** Mock `useIsIdp`, the react `useSyncExternalStore` shim, and `@/lib/useOnboarding` (`useOnboarding` returns a state set by the test; keep `onboardingActions` real). Mock `useOnboardingVariant` for Welcome's last-button wording.

  Snapshots:
  - Welcome, question 1, option A and option B.
  - Guided setup:
    - agent, not downloaded;
    - agent, downloaded;
    - token (step 2 "Install it");
    - a pending request (Approve step);
    - done, with an approved device and a picked template.
  - Signed out.
- [ ] **ProductShowcase pin:** the first slide.
- [ ] Run them twice, then commit: `Pin onboarding's Current markup`.

### Task 2: Shared parts

**Files:**
- Modify: `src/components/onboarding/parts.tsx`
- Test: `src/components/onboarding/parts.test.tsx`

- [ ] **Failing IDP tests:**
  - A chosen `ChoiceTile` has `idp:border-brand idp:bg-brand-50 idp:shadow-none`, and the unchosen one has `idp:hover:border-foreground/20`.
  - Every tile carries `IDP_FOCUS`.
  - `OnboardingFrame`'s header has `idp:h-13 idp:border-border-subtle`.
  - `TokenKey`'s code box has `idp:rounded-md idp:bg-muted`, and its hint has `idp:text-text-tertiary`.
  - The pins stay green.
- [ ] **Implement:** the classes above. Group the selected classes in `ui/look.ts` as `IDP_CHOICE_ON` and `IDP_CHOICE_OFF` (Task 3 reuses them).
- [ ] Run, then commit: `Onboarding parts under IDP: selected answer tiles, 52px frame header, token field`.

### Task 3: Guided setup

**Files:**
- Modify: `src/pages/onboarding/GuidedSetup.tsx`
- Test: `src/pages/onboarding/Onboarding.test.tsx`

- [ ] **Failing IDP tests:**
  - Agent step, not downloaded: Download is `data-variant="default"` and Continue is `data-variant="outline"` and disabled. Exactly one `data-variant="default"`.
  - Agent step, downloaded: Download is outline and Continue is default. Exactly one default.
  - Every h1 has `idp:font-bold`.
  - The "Install it" numbered list uses the disc classes `idp:bg-gray-500 idp:text-white idp:text-[13px]`.
  - A picked starter policy has `IDP_CHOICE_ON`.
  - The done screen's check is still `text-success-600`.
- [ ] **Implement:**
  - `useIsIdp()` for the Continue variant.
  - Add `variant` to the footer's `next` shape, defaulting to `'default'`.
  - The `idp:` classes.
- [ ] Run, then commit: `Guided setup under IDP: one solid button on the agent step, IDP heads, discs and choices`.

### Task 4: Welcome and the product picture

**Files:**
- Modify: `src/pages/onboarding/Welcome.tsx`, `src/components/onboarding/ProductShowcase.tsx`
- Test: `src/pages/onboarding/Onboarding.test.tsx`, `src/components/onboarding/ProductShowcase.test.tsx`

- [ ] **Failing IDP tests:**
  - Welcome h1 has `idp:font-bold`, and the "Pick any" line has `idp:text-text-tertiary`.
  - The showcase window has `idp:rounded-xl`.
  - Its header row has `idp:bg-muted idp:text-[13px]`.
  - Its body rows have `idp:border-border-subtle idp:text-[13px]`.
  - The status keeps its dot.
  - The pins stay green.
- [ ] **Implement:** the classes above.
- [ ] Run, then commit: `Welcome under IDP: bold question titles, IDP table in the product picture`.

### Task 5: Browser proof, gate, final review

- [ ] **Browser identity, Current look:** compare computed styles against base `1af09d5` on:
  - Welcome, both options;
  - Guided setup at each onboarding state (seeded through `uem-onboarding-v1`);
  - Signed out;
  - Enroll Windows, new tenant (the shared rows).

  Expected: 0 differences.
- [ ] **IDP checks:** every Review Focus item, with screenshots, including hovering and tabbing to a tile and the showcase pause. Restore localStorage afterwards.
- [ ] **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`, then `git checkout -- src`.
- [ ] **Final review:** review package plus a fresh Opus reviewer, given the Review Focus and the rulings. One test-first fix pass. List the rulings and deferred minors. Merge only when the owner says so.
