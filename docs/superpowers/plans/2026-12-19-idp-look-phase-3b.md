# IDP Look Phase 3b: Form Patterns. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, create flows take the IDP form anatomy, proved on Create policy:
- a numbered step header,
- the IDP footer bar,
- a Next button that is never greyed out (the reason shows under the question instead),
- a Note, a Callout, and the IDP change list on the review step.

**Architecture:** Same as Phase 3a.
- Restyling an existing part (Stepper, PageFooter) uses `idp:` classes or tokens, so every caller gets it.
- A structural difference on Create policy goes behind `useIsIdp()` in a separate branch, so the Current markup stays byte-identical.
- New parts go in `src/components/common/` and are exported from `index.ts`.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §6 (Stepper, PageFooter, Note, Callout, ReviewChanges) and §7 (Create policy row). The IDP reference is `C:\New folder\IDP Policy Engine\src\brand\`:
- `kit.tsx` and `kit.css`: Note at 1196 / 1059, Callout at 1154 / 1029, SaveBar at 2956 / 1293, ReviewChanges at 2737.
- `change-list.tsx`.
- `screens/device-profile-wizard.tsx` and `.css`: the step list and its footer.

## Owner decisions (19 Dec 2026)

- **Step header:** numbered steps, as in IDP. They are 24px discs joined by 1px lines. A finished step shows a tick on a grey disc; the current step is a blue disc with a dark, medium-weight label; upcoming steps are a grey disc with a muted label. Earlier steps stay clickable. There is no "Step 2 of 4" text.
- **Review step:** the IDP change list, "List" view, on the page itself. There is one grey block per section (What it does, Settings, Assign) with name and value rows. Create policy stays the only primary button; there is no review dialog.
- **Carried from the prototype (not asked):**
  - Next is never disabled. Pressed on an unfinished step, it stays put and shows the reason under the question.
  - The footer bar has white fill, a top hairline and a soft upward shadow. Its buttons are at least 148px wide. Cancel is on the left; Back and then the primary button are on the right.
  - The review step's overlap list becomes a Note: a white card with a blue heading.
  - The warning that the policy will block or ask before something becomes a notice Callout: an amber tint.

## Global Constraints

- **Current is pixel-identical.** Every change sits behind `data-look="idp"` (an `idp:` class or a token) or behind `useIsIdp()`.
- **Colour:** brand and gray only; amber appears only as the notice tint (`warning-*` tokens). There is one solid blue button per view.
- **Wording:** light only. No "AI" or "assistant". Sentence case. Buttons are verbs.
- **Merging:** never push. Merge into `claude/uem-product-revamp-9b8bc0` only when the owner says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`.
- **Tests:** import modules at the top of a test file, never `await import()` inside a test.

## Review Focus

1. **Every Stepper and PageFooter caller under Current:** 9 Stepper call sites and 7 PageFooter callers keep their classes. Pin before the change.
2. **Never-disabled Next:**
   - Pressing Next on an unfinished step must not advance.
   - It must show the reason next to the field that needs it.
   - Fixing the field clears the reason.
   - Clicking an earlier step never shows a reason.
3. **Step header clickability:** only finished steps and the current step can be clicked, the same as today.
4. **Change list values:** an empty value reads "None", muted. Long lists of targets wrap. Each value appears once: no review row repeats a number that is shown elsewhere on the review step.
5. **Footer bar width:** the buttons line up with the page's 32px padding under IDP and never cover the last control, because the bar is outside the scroll area.

---

### Task 1: Stepper, IDP look

**Files:**
- Modify: `src/components/common/Stepper.tsx`
- Test: `src/components/common/Stepper.test.tsx` (new)

- [ ] **Pin:** snapshot the Current markup (with `withoutIdp` on every class list) for 4 steps at current = 1, in both default and scrollable mode. Commit.
- [ ] **RED, IDP:**
  - The disc carries `idp:size-6 idp:text-[13px] idp:ring-0`.
  - A finished disc carries `idp:bg-gray-400 idp:border-transparent idp:text-white` and its tick is 12px.
  - The current disc carries `idp:bg-primary idp:text-primary-foreground`.
  - An upcoming disc carries `idp:bg-gray-400 idp:text-white idp:border-transparent`.
  - The connector carries `idp:bg-border`, including once its step is done.
  - Labels: the current one is `idp:text-foreground idp:font-medium`, finished ones `idp:text-text-secondary`, upcoming ones `idp:text-muted-foreground idp:font-normal`.
- [ ] **GREEN**, then commit.

### Task 2: PageFooter as the IDP footer bar

**Files:**
- Modify: `src/components/layout/PageFooter.tsx`
- Test: `src/components/layout/PageFooter.test.tsx` (new)

- [ ] **Pin:** the Current classes of the outer and inner divs (default, `wide`, `compact`). Commit.
- [ ] **RED, IDP:**
  - Outer: `idp:border-border-subtle idp:shadow-[0_-4px_16px_rgb(0_0_0/0.06)]`.
  - Inner: `idp:h-auto idp:py-4 idp:px-8 idp:max-w-none idp:gap-4`, with buttons at least 148px wide (`idp:[&_[data-slot=button]]:min-w-37`).
- [ ] **GREEN**, then commit.

### Task 3: Note and Callout

**Files:**
- Create: `src/components/common/Note.tsx`, `src/components/common/Callout.tsx`
- Test: `src/components/common/formParts.test.tsx` (new)

**Interfaces:**
- `Note({ title, children, action?, as? = 'h3' })`:
  - `role="note"`, white card, 1px border, rounded-lg, `px-4 py-3`, 14px text in the secondary colour.
  - A 16px Info icon in `text-primary`, and the heading 14px semibold in `text-primary`.
- `Callout({ tone? = 'info', title?, children })`, where `tone` is `'info' | 'notice' | 'negative' | 'positive' | 'neutral'`:
  - rounded-md, `px-3.5 py-2.5`, 14px text, no border, a 16px icon chosen by tone, and `title` as a strong line in the tone's colour.
  - Tints: info `bg-primary/5` with a `text-primary` icon; notice `bg-warning-50 text-warning-900`; negative `bg-danger-50 text-danger-900`; positive `bg-success-50 text-success-900`; neutral `bg-muted`.

- [ ] **RED:**
  - Note: `role="note"`, the heading's tag and classes, and the action slot.
  - Callout: the classes and icon for each tone, and the title.
- [ ] **GREEN**, then commit.

### Task 4: ChangeList (IDP review, List view)

**Files:**
- Create: `src/components/common/ChangeList.tsx`
- Test: `formParts.test.tsx`

**Interfaces:**
- `ChangeList({ sections: { title: string; rows: { label: string; value?: ReactNode }[] }[] })`:
  - Each section is an `h3` (14px semibold) followed by a `dl` block: `rounded-lg bg-muted/60 px-3 py-2` with a grid of `fit-content(320px) 1fr`, column gap 24px and row gap 8px.
  - Labels are muted. Values are ink and wrap.
  - A missing or empty value shows a muted "None".

- [ ] **RED:** sections in order, label and value pairs, and "None" for an empty value.
- [ ] **GREEN**, then commit.

### Task 5: Step reasons for Create policy

**Files:**
- Create: `src/lib/policySteps.ts`
- Test: `src/lib/policySteps.test.ts`

**Interfaces:**
- `stepIssue(step: number, draft: { kind?: string; name: string; all: boolean; include: string[] }): string | null` returns the sentence shown under the question when Next is pressed on an unfinished step. It returns `null` when the step is complete.
- `fieldOf(step)` names the field the reason sits under.

- [ ] **RED:** one test per step for the issue and `null` cases. The review step always returns `null`.
- [ ] **GREEN**, then commit. *The wording is the owner's to write: Learn-by-Doing.*

### Task 6: Create policy under IDP

**Files:**
- Modify: `src/pages/policies/CreatePolicy.tsx`
- Test: `src/pages/policies/CreatePolicy.test.tsx` (new; mock `useAllPolicies` and the group hooks; `MemoryRouter`)

Under IDP:
1. PageHeader (the back arrow from 3a).
2. The Stepper without its Card wrapper.
3. The step content.
4. The PageFooter: Cancel (ghost) | Back (ghost, from step 2) and Next (solid), or "Create policy" with a Check icon on the last step.

Next calls `stepIssue`. If there is an issue, it sets `tried` and does not advance; the reason shows under the field, with `role="alert"`, in danger text. When the step changes, the page scrolls to the top.

The review step shows:
- a `ChangeList` with the sections What it does (Type), Settings (Name, Description, When it happens, Content, Exception) and Assign (Assigned to, Excluded, Reach),
- then a Note, "Overlaps with N policies", when there are overlaps,
- then a notice Callout when the mode is not Monitor.

Under Current, nothing changes.

- [ ] **Pin:** the Current static markup at step 0, then commit. A static render can't reach later steps; the review step is covered by the `ChangeList` and `stepIssue` tests and by the browser check in Task 7.
- [ ] **RED, IDP:**
  - No Card wraps the Stepper.
  - The footer Next button is not `disabled`.
  - The footer is Cancel, then Next.
  - Under Current, the markup equals the pin.
- [ ] **GREEN**, then commit.

### Task 7: Browser proof and gate

- [ ] **Current identity:** the 18 Phase-2 views plus `/policies/new`, `/policies/automations/new` and `/devices/groups/new`, compared with `ae79e45` at 1280×768. Expect 0 differences.
- [ ] **IDP screenshots:** the step header at step 2; Next pressed on an empty name (the reason shows); the review step with its change list, Note and Callout; the footer bar.
- [ ] **Gate** passes; then a final Opus review.
