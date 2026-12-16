# Getting Started Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A live Getting Started page: first visit asks which platforms the admin manages, then shows a per-platform setup checklist whose setup steps finish in a side drawer and whose "Next" steps link to existing pages.

**Architecture:** Pure checklist logic in `src/lib/gettingStarted.ts` (tested with vitest). A small localStorage-backed hook (same `useSyncExternalStore` pattern as `src/lib/designVariant.ts`) holds platforms and step status. The page composes `PageHeader`, a platform question, checklist groups and one `Sheet` for setup steps.

**Tech Stack:** React 19, react-router 7, Tailwind 4, radix `Sheet` from `src/components/ui/sheet.tsx`, lucide icons, vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-getting-started-design.md`

## Global Constraints

- Follow DESIGN.md: gray when idle, brand blue only for progress, selection and the primary button; status is always dot/icon **+** label, never colour alone; no animation library (CSS transitions only); neutral copy, no exclamation marks in text.
- Reuse `src/components/ui/*` and `src/components/common/*` (`PageHeader`, `Button`, `Sheet`, `Progress`, `Input`, `Label`, `Badge`).
- State lives in localStorage key `uem-getting-started-v1`; a missing, corrupt or blocked store renders the first-visit question, never an error.
- Platforms, in this order: Windows, macOS, iPhone & iPad, Android, Linux.
- Route: `/getting-started`. Sidebar "Getting Started" under Overview becomes live.
- Drawer use departs from DESIGN.md's "drawers for read-only detail" law; it follows the MDM area's precedent (`OnboardingSheet` edits in a sheet) and was chosen as approach A. Each drawer is one short form, never multi-step.

## Review Focus

1. Admin picks only macOS **and** iPhone & iPad — Apple steps appear once, not twice.
2. Admin changes platforms after finishing steps — finished steps for still-chosen platforms stay done; steps for removed platforms disappear from the count.
3. localStorage holds garbage or an old shape — page shows the question, no crash.
4. Zero platforms selected — Continue is disabled; no empty checklist is shown.
5. "Enroll your first device" stays locked until every required step of at least one chosen platform is done.

---

### Task 1: Checklist logic

**Files:**
- Create: `src/lib/gettingStarted.ts`
- Test: `src/lib/gettingStarted.test.ts`

**Interfaces:**
- Produces:
  - `type Platform = 'windows' | 'macos' | 'ios' | 'android' | 'linux'`
  - `const PLATFORMS: { id: Platform; label: string }[]` (labels: Windows, macOS, iPhone & iPad, Android, Linux)
  - `type GroupId = 'apple' | 'windows' | 'android' | 'linux' | 'next'`
  - `type StepId = 'apns' | 'abm' | 'winEnroll' | 'entra' | 'androidEnterprise' | 'linuxAgent' | 'enroll' | 'policy' | 'app'`
  - `interface StepDef { id: StepId; group: GroupId; title: string; why: string; optional?: boolean; to?: string }` (a step with `to` is a link; without, it opens the drawer)
  - `type StepStatus = 'todo' | 'attention' | 'done' | 'locked'`
  - `interface GSState { platforms: Platform[]; done: StepId[] }`
  - `stepsFor(platforms: Platform[]): StepDef[]` — platform groups in PLATFORMS order (macOS/iOS both map to one `apple` group), then `next`; `[]` for no platforms
  - `statusOf(step: StepDef, state: GSState): StepStatus` — done if in `state.done`; `enroll` is `locked` until `firstDeviceReady`; a required, not-done platform step is `attention`; otherwise `todo`
  - `firstDeviceReady(state: GSState): boolean` — true when every required step of at least one chosen platform group is done
  - `progress(steps: StepDef[], state: GSState): { done: number; total: number }`
  - `parseState(raw: string | null): GSState` — tolerant; unknown platforms/steps dropped; bad JSON → `{ platforms: [], done: [] }`

Step catalog (exact titles; `why` copy is the builder's):
apple: `apns` "Upload Apple push certificate", `abm` "Connect Apple Business Manager" (optional) · windows: `winEnroll` "Turn on Windows enrollment", `entra` "Connect Microsoft Entra ID" (optional) · android: `androidEnterprise` "Bind Android Enterprise" · linux: `linuxAgent` "Download the Linux agent" · next: `enroll` "Enroll your first device" `to: '/devices'`, `policy` "Create your first policy" `to: '/mdm/windows/policies'`, `app` "Add an app" `to: '/mdm/apple/app-library'`.

- [ ] **Step 1: Write the failing tests**

```ts
describe('stepsFor', () => {
  it('returns nothing for no platforms', () => expect(stepsFor([])).toEqual([]))
  it('shows Apple steps once for macOS + iPhone', () =>
    expect(stepsFor(['macos', 'ios']).filter((s) => s.group === 'apple').map((s) => s.id)).toEqual(['apns', 'abm']))
  it('orders groups by platform then next', () =>
    expect([...new Set(stepsFor(['android', 'windows']).map((s) => s.group))]).toEqual(['windows', 'android', 'next']))
})
describe('statusOf / firstDeviceReady', () => {
  const st = (done: StepId[]): GSState => ({ platforms: ['windows', 'macos'], done })
  const step = (id: StepId) => stepsFor(['windows', 'macos']).find((s) => s.id === id)!
  it('marks a required unfinished step as attention', () => expect(statusOf(step('apns'), st([]))).toBe('attention'))
  it('marks an optional unfinished step as todo', () => expect(statusOf(step('abm'), st([]))).toBe('todo'))
  it('locks enroll until one platform is ready', () => {
    expect(statusOf(step('enroll'), st(['apns']))).toBe('todo')
    expect(statusOf(step('enroll'), st([]))).toBe('locked')
  })
  it('optional steps do not block readiness', () => expect(firstDeviceReady(st(['winEnroll']))).toBe(true))
})
describe('progress', () => {
  it('ignores done steps of platforms no longer chosen', () =>
    expect(progress(stepsFor(['windows']), { platforms: ['windows'], done: ['apns', 'winEnroll'] }).done).toBe(1))
})
describe('parseState', () => {
  it('survives garbage', () => expect(parseState('{nope')).toEqual({ platforms: [], done: [] }))
  it('drops unknown values', () =>
    expect(parseState(JSON.stringify({ platforms: ['windows', 'beos'], done: ['apns', 'x'] }))).toEqual({ platforms: ['windows'], done: ['apns'] }))
  it('handles null', () => expect(parseState(null)).toEqual({ platforms: [], done: [] }))
})
```

Plus the `progress` total test written by the human in Task 1 Step 3.

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/lib/gettingStarted.test.ts` → FAIL (module not found)
- [ ] **Step 3: Implement the module.** `progress` body is the human's contribution (whether optional steps count toward the total; spec proposes they count). Leave one `TODO(human)` there.
- [ ] **Step 4: Run to verify pass** — same command → PASS
- [ ] **Step 5: Commit** — `git add src/lib/gettingStarted.ts src/lib/gettingStarted.test.ts && git commit -m "Getting Started: checklist logic"`

### Task 2: Stored state hook

**Files:**
- Create: `src/lib/useGettingStarted.ts`

**Interfaces:**
- Consumes: `GSState`, `Platform`, `StepId`, `parseState` from Task 1
- Produces: `useGettingStarted(): { state: GSState; setPlatforms(p: Platform[]): void; markDone(id: StepId): void; reset(): void }`

- [ ] **Step 1: Implement** with `useSyncExternalStore` like `designVariant.ts`; key `uem-getting-started-v1`; writes wrapped in try/catch; cache the parsed snapshot per raw string so the snapshot is referentially stable.
- [ ] **Step 2: Typecheck** — `npx tsc -b` → no errors
- [ ] **Step 3: Commit**

### Task 3: Page, drawer, route and sidebar

**Files:**
- Create: `src/pages/gettingStarted/GettingStarted.tsx`
- Create: `src/components/gettingStarted/PlatformQuestion.tsx` — `({ initial: Platform[]; onContinue(p: Platform[]): void; onCancel?(): void })`
- Create: `src/components/gettingStarted/StepRow.tsx` — `({ step: StepDef; status: StepStatus; onOpen(): void })`
- Create: `src/components/gettingStarted/SetupSheet.tsx` — `({ step: StepDef | null; onClose(): void; onDone(id: StepId): void })`
- Modify: `src/App.tsx` (route `getting-started`), `src/components/layout/Sidebar.tsx` (live item + remaining count)

**Interfaces:**
- Consumes: Task 1 exports, `useGettingStarted`

- [ ] **Step 0:** Run `ui-consistency:finding-patterns` on the Devices and Windows Policies pages; build against its checklist.
- [ ] **Step 1: PlatformQuestion** — heading "Which devices will you manage?", subline "Pick all that apply. You can change this later.", five selectable tiles (gray idle, `border-brand/40 bg-brand/5` + check when selected, keyboard toggles), primary "Continue" disabled at zero.
- [ ] **Step 2: StepRow** — status icon + label (done: check "Done"; attention: red alert icon "Required"; todo: empty circle, "Optional" when optional; locked: lock "Set up a platform first"), title, why text, right side: "Set up" button (drawer steps), link arrow (link steps), nothing when done or locked.
- [ ] **Step 3: SetupSheet** — one short form per drawer step (apns: file input for .pem + Apple ID; abm: server token file; winEnroll: switch "Allow Windows devices to enroll"; entra: tenant ID; androidEnterprise: Google account email + "Bind" button; linuxAgent: download button + copyable install command). Primary button marks done and closes. Cancel closes without change.
- [ ] **Step 4: Page** — no platforms → PlatformQuestion fills the content area. Otherwise `PageHeader` title "Getting started", description "Set up {platform list} · {done} of {total} done", `Progress` bar, actions: "Change platforms" (secondary) which reopens the question with current selection. Groups as sections with headings Apple / Windows / Android / Linux / Next steps.
- [ ] **Step 5: Route + sidebar** — `{ path: 'getting-started', element: <GettingStarted /> }`; Sidebar Getting Started gets `to: '/getting-started'` and a small gray count of remaining required+optional steps (hidden at 0 or before platforms are chosen).
- [ ] **Step 6: Verify** — `npx tsc -b && npx vitest run` pass; then in the running app check the five Review Focus cases.
- [ ] **Step 7: Commit**

## UI checklist (ui-consistency:finding-patterns, reference: Apple Profiles list + OnboardingSheet, level 7)

- Page holder `div.space-y-6` — 16/16 pages with PageHeader (L4).
- Header `PageHeader` title/description/actions — 16 pages (L4).
- Checklist group: `Card className="gap-0 p-0"` (13, most common), rows `divide-y`.
- Platform tile: `<button type="button" aria-pressed>` `rounded-lg border p-3 text-left transition-colors`; on `border-brand/40 bg-brand/5`, off `border-border hover:bg-secondary/60` — 7 uses (UploadAppDrawer, AddAppsSheet).
- Sheet: `SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md"`; header `border-b px-6 py-4 text-left` (9); footer `flex-row justify-end gap-2 border-t px-6 py-3` (4); close guard `useConfirmClose` (13 files).
- Progress: shared `ui/progress` (first page use).
- Status: icon + label, never colour alone (DESIGN.md law).
