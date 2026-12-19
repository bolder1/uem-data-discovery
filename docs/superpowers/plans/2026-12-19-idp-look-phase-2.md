# IDP Look Phase 2: Primitives Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the six shared primitives (button, badge and pill, tabs, table, input/select/textarea/switch, sheet) take the IDP's anatomy, while Look = Current stays pixel-identical.

**Architecture:** One Tailwind variant, `idp:`, matches only inside `<html data-look="idp">`. Each primitive keeps its Current classes untouched and adds `idp:` classes beside them. Values a caller commonly overrides (heights, widths, cell padding) go through a token instead of an `idp:` class, so the caller's own class still wins under both looks. Tests render each primitive to static markup and check two things: the classes with `idp:` stripped equal a snapshot taken before the change, and the `idp:` classes are the ones this plan names.

**Tech Stack:** React 19, Tailwind v4 (`@custom-variant`), class-variance-authority, tailwind-merge via `cn()`, Vitest 5 (node environment, `react-dom/server`).

**Spec:** `docs/revamp/05-idp-look-plan.md` (§6 Component inventory, §8 Phase 2). Values come from the shipped IDP (`C:/New folder/IDP Policy Engine/src/brand/rebrand.css` over `console-theme.css` over `kit.css`).

## Owner decisions (19 Dec 2026), overriding the spec where they differ

1. **Secondary button = white outline** (white fill, 1px border, grey hover), as the shipped IDP draws it. It is not an inset grey fill.
2. **Tables keep a frame**: 1px border, 8px corners. A table already inside a card or a boxed wrapper gets no second frame.
3. **Pills drop the dot.** They are tinted text pills with 6px corners and no visible border. Inline status (dot + label, no pill) keeps its dot; without it the status would lose its colour entirely. That part is my call, not the owner's.

## Global Constraints

- Current look pixel-identical: all 18 baseline views diff to 0 (the `lookSnap` tooling on :5181).
- Brand + gray only. No new hues. Status colour only from the `success`/`warning`/`danger` ramps.
- Tables: content and headers left-aligned. Only the action column is centred (CLAUDE.md).
- Light only. No "AI" or "assistant" in the UI.
- No new `text-[10px]`/`text-[11px]` and no banned palette families (`noPalette.test.ts`).
- Never push. Merge into `claude/uem-product-revamp-9b8bc0` only on the owner's word.

## Review Focus

1. **A caller's className under IDP.** A caller that passes `bg-*`, `rounded-*`, `h-*`, `px-*` or `max-w-*` to a primitive should still get its own value. Where an `idp:` class would beat it, the value goes through a token instead. Tests: Task 5 (caller `pl-4` on a cell) and Task 7 (caller `sm:max-w-lg` on a sheet).
2. **Double frames.** A table inside a `Card` or a `data-table-frame` box shows exactly one border under IDP (Task 5 test plus the browser check in Task 8).
3. **Destructive buttons in dialogs** (30 uses) become red outline under IDP. They must still read as the danger action: red text on white, at least 4.5:1 (Task 2 browser contrast check in Task 8).
4. **Disabled controls under IDP** must still read as disabled. The IDP has no disabled rule for inputs, so inputs keep Current's `opacity-50` (Task 6 test asserts no `idp:disabled:` override on Input).
5. **Portalled primitives** (Select content, Sheet, Dialog footers) restyle, since `data-look` sits on `<html>` (Task 8 opens one of each).

---

### Task 1: The `idp:` variant and the class-test helper

**Files:**
- Modify: `src/index.css` (next to `@custom-variant dark`)
- Create: `src/lib/classes.test-utils.ts`
- Modify: `src/lib/tokens.test.ts`
- Modify: `docs/revamp/05-idp-look-plan.md` §6 (record the three owner decisions), `DESIGN.md` (one paragraph: under the IDP look pills carry no dot; inline status keeps dot + label; how to use `idp:`)

**Interfaces:**
- Produces: the Tailwind variant `idp:`, and
  - `classesOf(el: React.ReactElement, slot: string): string[]`, the class list of the first element with `data-slot={slot}` in `renderToStaticMarkup(el)`
  - `withoutIdp(cls: string[]): string`, the classes without any containing `idp:`, joined by a single space
  - `idpOnly(cls: string[]): string[]`, only the classes containing `idp:`

- [ ] **Step 1: Write the failing test** in `tokens.test.ts`: `it('defines the idp variant on the look attribute')`, asserting the CSS contains `@custom-variant idp (&:is([data-look='idp'] *));`.
- [ ] **Step 2: Run** `npx vitest run src/lib/tokens.test.ts`. Expected: 1 failed.
- [ ] **Step 3: Add the variant** to `index.css`. It uses `:is`, not `:where`, so an `idp:` class outranks the same utility without the variant, including its `hover:` form. In the same step, map `--color-focus-halo: var(--focus-halo)` in `@theme inline`, since Phase 1 defined the token but not its utility. Add a `tokens.test.ts` assertion for that line too.
- [ ] **Step 4: Write `classes.test-utils.ts`** with the three helpers above (use `react-dom/server` and a regex over `data-slot="…" … class="…"`; the order of attributes React emits is `data-slot` before `class`).
- [ ] **Step 5: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 6: Commit** `IDP look: idp: variant, class-test helpers, owner decisions recorded`.

### Task 2: Buttons

**Files:**
- Create: `src/components/ui/look.ts`
- Modify: `src/components/ui/button.tsx`
- Test: `src/components/ui/button.test.tsx`

**Interfaces:**
- Produces: `IDP_FOCUS: string` = `idp:focus-visible:ring-4 idp:focus-visible:ring-focus-halo idp:focus-visible:border-primary`, used by Tasks 2, 4 and 6.

- [ ] **Step 1: Pin Current.** Write `button.test.tsx` with `it.each` over every variant (`default destructive outline secondary ghost link`) and size (`default xs sm lg icon icon-sm icon-lg`): `expect(withoutIdp(classesOf(<Button variant={v} size={s}/>, 'button'))).toMatchSnapshot()`. Run it on unchanged code to record the snapshot. Commit the snapshot alone (`Pin Current button classes`).
- [ ] **Step 2: Write the failing IDP tests:**
  - `outline` includes `idp:shadow-none`, `idp:hover:bg-muted`, `idp:hover:border-border-strong`, `idp:active:bg-accent`.
  - `default` includes `idp:hover:bg-brand-hover`, `idp:active:bg-brand-active`.
  - `destructive` includes `idp:bg-transparent`, `idp:text-danger-700`, `idp:border`, `idp:border-danger-500`, `idp:hover:bg-danger-50`.
  - `ghost` includes `idp:text-muted-foreground`, `idp:hover:bg-accent`, `idp:hover:text-foreground`.
  - Every variant includes `idp:disabled:opacity-45` and every class of `IDP_FOCUS`.
  - `sm` includes `idp:text-[13px]`.
  - No `idp:` class starts with `idp:h-`, `idp:size-`, `idp:px-` or `idp:rounded`; heights and corners already come from Phase 1 tokens.
- [ ] **Step 3: Run** `npx vitest run src/components/ui/button.test.tsx`. Expected: the IDP tests fail; the snapshot passes.
- [ ] **Step 4: Add the classes** to `buttonVariants` (base string for focus and disabled; per variant for the rest).
- [ ] **Step 5: Run** `npx vitest run`. Expected: all pass, snapshot unchanged.
- [ ] **Step 6: Commit** `IDP look: buttons (white outline secondary, red outline danger, halo focus)`.

### Task 3: Badge and the one pill

**Files:**
- Modify: `src/components/ui/badge.tsx`
- Modify: `src/components/common/badges.tsx` (add `Pill`, `StatusDot` change; the three status badges use `Pill`)
- Modify: `src/components/apps/forms.tsx` (`StatusPill`), `src/components/v2/tables.tsx` (`StatusPill`), `src/components/windowsPolicy/PolicyStatusBadge.tsx`, `src/components/discovery/ScopeTable.tsx` (`ExposurePill`), plus `RiskBadge` wherever it is defined
- Test: `src/components/common/badges.test.tsx`

**Interfaces:**
- Produces: `Pill({ className, children }: { className?: string; children: React.ReactNode })`. It renders `<span data-slot="pill">` with the shared pill classes, merged with `className` (the tone's `badge` classes).

- [ ] **Step 1: Pin Current.** Snapshot `withoutIdp` of the outer span for `ConnectionStatusBadge pill`, `ScanStatusBadge pill`, `AppStatusBadge`, `forms StatusPill tone="success"`, `PolicyStatusBadge`, `ExposurePill public`, `RiskBadge`, and `<Badge variant>` for each variant. For components without a `data-slot`, temporarily read the first `span`; Step 3 adds the slot, and the helper is then pointed at `pill`. Record the snapshots on unchanged code and commit.
- [ ] **Step 2: Write the failing IDP tests:**
  - Every pill includes `idp:rounded-md` and `idp:border-transparent`.
  - `StatusDot` includes `idp:in-data-[slot=pill]:hidden`.
  - `Badge` includes `idp:rounded-md`, and its `secondary` variant includes `idp:bg-accent` and `idp:text-muted-foreground`.
  - Each pill's `withoutIdp` classes equal its pinned snapshot.
- [ ] **Step 3: Implement** `Pill` and move the seven pill call sites onto it. If a site's classes differ from `Pill`'s (for example, `whitespace-nowrap`), pass the difference as `className` so the Current snapshot holds.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** `IDP look: one Pill, no dot inside pills, 6px corners`.

### Task 4: Tabs

**Files:** Modify `src/components/ui/tabs.tsx`. Test `src/components/ui/tabs.test.tsx`.

- [ ] **Step 1: Pin Current.** Snapshot `withoutIdp` for `tabs-list` and `tabs-trigger` under both `variant="default"` and `variant="line"`. Commit.
- [ ] **Step 2: Write the failing IDP tests:**
  - The list includes `idp:data-[variant=default]:bg-accent`, `idp:data-[variant=default]:p-0.5`, and `idp:data-[variant=line]:border-b idp:data-[variant=line]:border-border-subtle`.
  - The trigger includes `idp:text-text-tertiary`, `idp:hover:text-foreground`, `idp:group-data-[variant=default]/tabs-list:text-[13px]`, the line tab height `idp:group-data-[variant=line]/tabs-list:h-ctl`, and the underline sitting on the bar rule, `idp:group-data-[orientation=horizontal]/tabs:after:bottom-[-1px]`.
  - Every class of `IDP_FOCUS` is present.
- [ ] **Step 3: Run**, then **implement**, then **run** `npx vitest run`. Expected: all pass. Active line text stays `text-primary` (unchanged), and the IDP's orange becomes our blue brand.
- [ ] **Step 4: Commit** `IDP look: line tabs on a hairline, segmented track in grey`.

### Task 5: Table

**Files:**
- Modify: `src/index.css` (tokens `--cell-px: 0.5rem` in `:root`, `1rem` under IDP)
- Modify: `src/components/ui/table.tsx`
- Modify: the boxed wrappers in `apps/forms.tsx`, `apps/ScopeDevicesSheet.tsx`, `apps/ScopeTableEditor.tsx`, `devices/tabs.tsx`, `pages/reports/AuditLog.tsx`, `pages/settings/AdminsRoles.tsx`: add `data-table-frame` to the element that already draws the border (attribute only, no class change)
- Test: `src/components/ui/table.test.tsx`

- [ ] **Step 1: Pin Current.** Snapshot `withoutIdp` for `table-container`, `table-header`, `table-row`, `table-head` and `table-cell`. Commit. (The `px-2` to `px-(--cell-px)` swap changes the class text but not the pixels; Step 4 updates that one snapshot line on purpose, and the browser diff in Task 8 proves the pixels.)
- [ ] **Step 2: Write the failing IDP tests:**
  - The container includes `idp:rounded-lg idp:border`, `idp:in-data-[slot=card]:border-0`, `idp:in-data-[table-frame]:border-0`.
  - The header includes `idp:[&_tr]:border-transparent`.
  - The head includes `idp:h-head`, `idp:bg-muted`, `idp:text-muted-foreground`, `idp:text-[13px]`, `idp:first:rounded-tl-lg idp:last:rounded-tr-lg`.
  - The row includes `idp:border-border-subtle` and `idp:hover:bg-muted`.
  - The cell includes `idp:h-row`.
  - Cell and head use `px-(--cell-px)`, and `cn('px-(--cell-px)', 'pl-4')` keeps `pl-4` (caller wins).
  - No `text-right` anywhere in `table.tsx`.
- [ ] **Step 3: Run** `npx vitest run src/components/ui/table.test.tsx`. Expected: IDP tests fail.
- [ ] **Step 4: Implement**, add the six `data-table-frame` attributes, and update the cell/head snapshot line for `px-(--cell-px)`. Then run the per-file check: `grep -rn "data-table-frame" src | wc -l`. Expected: 6.
- [ ] **Step 5: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 6: Commit** `IDP look: framed tables, grey header band, 44/52 rows`.

### Task 6: Input, select, textarea, switch

**Files:** Modify `src/components/ui/look.ts` (add `IDP_FIELD`), `input.tsx`, `select.tsx` (trigger), `textarea.tsx`, `switch.tsx`. Test `src/components/ui/fields.test.tsx`.

**Interfaces:**
- Produces: `IDP_FIELD: string` = `idp:shadow-none idp:hover:border-border-strong idp:placeholder:text-text-placeholder` plus `IDP_FOCUS`.

- [ ] **Step 1: Pin Current.** Snapshot `withoutIdp` for `input`, `select-trigger` (size default and sm), `textarea`, `switch` and `switch-thumb`. Commit.
- [ ] **Step 2: Write the failing IDP tests:**
  - Input, select trigger and textarea each include every class of `IDP_FIELD`, and none has an `idp:disabled:` class (Review Focus 4).
  - The switch includes `idp:h-6 idp:w-11`, `idp:data-[state=unchecked]:bg-background idp:data-[state=unchecked]:border-gray-600`, `idp:data-[state=checked]:bg-primary`.
  - The thumb includes `idp:size-[18px]`, `idp:data-[state=checked]:translate-x-[22px]`, `idp:data-[state=unchecked]:translate-x-0.5`, and `idp:data-[state=unchecked]:bg-gray-700`.
- [ ] **Step 3: Run**, then **implement**, then **run** `npx vitest run`. Expected: all pass.
- [ ] **Step 4: Commit** `IDP look: 40px fields with halo focus; 44x24 switch`.

### Task 7: Sheet

**Files:** Modify `src/index.css` (`--sheet-w: 24rem` in `:root`, `560px` under IDP), `src/components/ui/sheet.tsx`. Test `src/components/ui/sheet.test.tsx`.

- [ ] **Step 1: Pin Current.** Snapshot `withoutIdp` for `sheet-overlay`, `sheet-content` (side right and left), `sheet-header`, `sheet-footer` and `sheet-title`. Render them inside an open `Sheet` (`open` prop) through `renderToStaticMarkup`. If a portal renders nothing on the server, call the component functions' `cva`/class strings directly and note that in the ledger. Commit.
- [ ] **Step 2: Write the failing IDP tests:**
  - The overlay includes `idp:bg-foreground/40`.
  - The right side uses `sm:max-w-(--sheet-w)` in place of `sm:max-w-sm`, and `cn(that, 'sm:max-w-lg')` keeps `sm:max-w-lg` (caller wins).
  - The content includes `idp:border-l-0` and `idp:shadow-[0_16px_48px_rgba(33,37,41,0.18)]`.
  - The header includes `idp:px-5 idp:py-4 idp:border-b idp:border-border-subtle`.
  - The title includes `idp:text-base`.
  - The footer includes `idp:flex-row idp:justify-end idp:px-5 idp:py-4 idp:border-t idp:border-border-subtle`.
  - The close button includes `idp:size-ctl-sm idp:rounded-md idp:hover:bg-accent`.
- [ ] **Step 3: Run**, then **implement**, then **run** `npx vitest run`. Expected: all pass. Under Current, `--sheet-w: 24rem` equals `max-w-sm`, so the pixels hold.
- [ ] **Step 4: Commit** `IDP look: sheet chrome (scrim, hairlines, 560 default)`.

### Task 8: Prove both looks in the browser

**Files:** none (the ledger records the results).

- [ ] **Step 1: Current pixel identity.** On :5181 with Look = Current, run `eval(localStorage.snapSrc); await snap('cmp', page)` for all 18 baseline views. Expected: 0 differences each. Any difference is a bug in the task that caused it, never a re-baseline.
- [ ] **Step 2: IDP screenshots.** With Nav = Proposed and Look = IDP, screenshot Devices (table, pills, toolbar buttons), a device detail page (line tabs), Policies → New (fields, switch), App Management (a sheet open) and a delete dialog (danger button). Check by eye against the spec values above.
- [ ] **Step 3: Contrast.** With the IDP look, these pairs must reach at least 4.5:1: danger text on white, pill text on its tint (all three tones), tertiary tab label on white, placeholder on white. Record each ratio in the ledger.
- [ ] **Step 4: Double frames.** Under IDP, open every page from Task 5's list plus two `Card` tables. Each table shows exactly one border.
- [ ] **Step 5: Gate.** Run `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`. Expected: all exit 0.
