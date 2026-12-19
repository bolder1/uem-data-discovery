# IDP Look Phase 3a: Shell and List Patterns. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the shell (rail, top bar, page padding) and the list patterns (page head, toolbar, row menu, pager, bulk bar, empty and no-match states) take the IDP anatomy. All policies is the reference page: it should look like an IDP list page.

**Architecture:**
- Pure styling goes through `idp:` classes or tokens, as in Phase 2.
- Structural differences go behind one hook, `useIsIdp()`: a back arrow instead of a crumb trail, plus selection, the pager and the bulk bar on All policies. Components branch on that hook, so the Current markup is unchanged.
- New shared parts go in `src/components/common/` and are exported from its `index.ts`.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §4–§8. The IDP anatomy reference is the prototype at `C:\New folder\IDP Policy Engine\src\brand\` (`admin/AdminList.tsx`, `screens/page-bar.tsx`, `screens/pager.tsx`, `screens/bulk-bar.tsx`, `empty.tsx`, `kit.tsx`).

## Owner decisions (19 Dec 2026)

- **Phase 3 is split.**
  - 3a (this plan): shell and list patterns, proved on All policies.
  - 3b (next): save bar, Note, Callout, ReviewChanges and the step header, proved on Create policy.
- **Bulk bar:** light, as in IDP. A white card with a border and a soft shadow, floating centred 32px above the bottom. It shows the count, then the actions, then ✕.
- **Page head:** a back arrow to the parent ("← Policies"), taken from the last crumb that has a link. Top-level pages show no crumb.
- **Pager:** the full pager. "Rows per page" (10, 25, 50, 100), then "1–25 of 140", then ‹, numbered pages, and ›.
- **All policies gets selection:** a checkbox column, and a bulk bar with Turn on, Turn off and Delete. Delete asks for confirmation.
- **Already decided:** the navy rail (`471e553`) and the blue brand. The rail's active edge is blue, not the prototype's orange.

## Global Constraints

- `Current` stays pixel-identical. Every visual change is behind `data-look="idp"`, either as an `idp:` class or a token, or behind `useIsIdp()`.
- Brand and gray only. One solid blue button per view. Status is a dot and a label inline; pills have no dot.
- Tables: left-aligned. Only the action column is centred: the checkbox column, and the ⋯ column on the right.
- Light only. No "AI" or "assistant" wording. Sentence case. Buttons are verbs.
- Never push. Merge into `claude/uem-product-revamp-9b8bc0` only when the owner says so.
- Gate: `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`.

## Review Focus

1. **Current identity on all 44 PageHeader pages.** Under Current, the trail, the `text-2xl` title and the layout must not change. Pin the markup before the change.
2. **Back crumb edge cases.** No crumbs, crumbs without links, and a last crumb with a link. Expected: the arrow points to the last crumb that has a `to`, and there is nothing when none does.
3. **Pager boundaries.** 0 rows, exactly one page, the last page partly full, changing the page size while on a late page (clamp to the last page), and filters shrinking the list (reset to page 1).
4. **Selection and filters.** Selected rows hidden by a filter must not be acted on. Bulk actions apply only to visible selected rows, or the selection clears when filters change. Esc clears the selection.
5. **Bulk Delete undo and audit.** The confirm dialog names the count. Afterwards the list and the status banner stay coherent, with no ghost rows on Home.

---

### Task 1: `useIsIdp()` and shell tokens

**Files:**
- Modify: `src/lib/look.ts`, `src/index.css`, `src/components/layout/{Sidebar,Topbar,AppShell,ProposedNav}.tsx`
- Test: `src/lib/look.test.ts`, `src/lib/tokens.test.ts`, `src/components/layout/shell.test.tsx` (new)

**Interfaces:**
- Produces:
  - `useIsIdp(): boolean`, the effective look as consumed by T2–T8.
  - Tokens `--rail-w` (260px Current, 235px IDP), `--topbar-h` (4rem, 52px), `--page-px` (Current keeps its classes), `--page-pt` and `--page-pb` (IDP 32, 32, 56px).

- [ ] Pin the Current classes of the Sidebar `aside`, the Topbar `header`, the AppShell `main` and the ProposedNav active row (snapshot with `withoutIdp`), and commit.
- [ ] RED:
  - `useIsIdp` returns true only for `look=idp` with `nav=proposed`. Test the pure `isIdp(look, nav)` it wraps.
  - `aside` uses `w-(--rail-w)`. Topbar uses `h-(--topbar-h)`.
  - The active nav row has `idp:border-l-[3px] idp:border-primary idp:rounded-l-none`.
  - `main` has `idp:px-8 idp:pt-8 idp:pb-14`.
  - CSS: `:root` and IDP define `--rail-w` and `--topbar-h` with the values above.
- [ ] GREEN, then commit.

### Task 2: PageHeader, IDP head

**Files:**
- Modify: `src/components/common/PageHeader.tsx`
- Test: `src/components/common/PageHeader.test.tsx` (new)

**Interfaces:**
- Consumes `useIsIdp`.
- Produces `backCrumb(crumbs?: Crumb[]): Crumb | undefined`, the last crumb that has a `to`.

- [ ] Pin the Current markup (trail, `h1` classes) and commit.
- [ ] RED:
  - `backCrumb` covers the cases in Review Focus 2.
  - Under IDP the markup has a `data-slot="back-crumb"` link with an ArrowLeft and the crumb's label.
  - No `ChevronRight` trail.
  - The `h1` has `text-xl font-bold`.
  - The description has `text-text-tertiary max-w-[68ch]`.
  - Under Current the markup equals the pinned snapshot.
- [ ] GREEN, then commit.

### Task 3: EmptyState (IDP) and NoMatches

**Files:**
- Modify: `src/components/common/EmptyState.tsx`
- Create: `src/components/common/NoMatches.tsx`
- Test: `src/components/common/EmptyState.test.tsx` (new)

**Interfaces:**
- Produces `NoMatches({ noun, query?, filtered?, onClear, compact? })`.
- The title reads `No {noun} match “{query}”`, or `No {noun} match these filters`.
- The button reads "Clear search", "Clear filters" or "Clear search and filters".

- [ ] Pin the Current EmptyState classes.
- [ ] RED:
  - Under IDP: no dashed border, the icon sits in a 48px round tint, and `compact` reduces the padding.
  - NoMatches renders all three titles and button labels.
- [ ] GREEN, then commit.

### Task 4: PageBar and RowMenu

**Files:**
- Create: `src/components/common/PageBar.tsx`, `src/components/common/RowMenu.tsx`
- Test: `src/components/common/listParts.test.tsx` (new)

**Interfaces:**
- `PageBar({ left, right })`: `data-slot="page-bar"`, flex with space-between, 12px gaps, wraps.
- `RowMenu({ label, items: { label, onSelect, danger? }[] })`: a ghost `icon-sm` button with `EllipsisVertical`, and `aria-label` set to `label`, in a DropdownMenu. Danger items are red text.

- [ ] RED: the slot and order (left then right); RowMenu's trigger has the aria-label and the ghost icon-sm variant.
- [ ] GREEN, then commit.

### Task 5: Pager and `usePaging`

**Files:**
- Create: `src/components/common/Pager.tsx`, `src/lib/paging.ts`
- Test: `src/lib/paging.test.ts`, `listParts.test.tsx`

**Interfaces:**
- `paginate(total, page, size): { page, pages, start, end }` with clamping. `start` and `end` are 1-based; 0 rows gives 0–0 of 0 and 1 page.
- `pageNumbers(page, pages): (number | '…')[]`: first, last, current ±1, and ellipses.
- `usePaging(total, { resetKey })`: `{ page, size, setPage, setSize }`. Resets to 1 when `resetKey` changes; the size defaults to 25.
- `Pager({ page, pages, size, total, onPage, onSize })`.

- [ ] RED: every case in Review Focus 3 for `paginate`; `pageNumbers(5, 10)` gives `[1,'…',4,5,6,'…',10]`; and the Pager markup shows "Rows per page", "1–25 of 140" and `aria-current="page"` on the current page.
- [ ] GREEN, then commit.

### Task 6: BulkBar and `useSelection`

**Files:**
- Create: `src/components/common/BulkBar.tsx`, `src/lib/selection.ts`
- Test: `src/lib/selection.test.ts`, `listParts.test.tsx`

**Interfaces:**
- `toggle(set, id)`, `toggleAll(set, visibleIds)` and `visibleSelected(set, visibleIds)` as pure functions.
- `useSelection(visibleIds)`: `{ selected: string[], isSelected, toggle, toggleAll, clear, allChecked, someChecked }`. `selected` is always intersected with `visibleIds`.
- `BulkBar({ count, noun, actions: { label, onClick, danger? }[], onClear })`: `role="region"` with `aria-label="Bulk actions"`, the count reads "{n} selected", and Esc calls `onClear`. Renders nothing at count 0.

- [ ] RED:
  - `visibleSelected` drops hidden ids, covering Review Focus 4.
  - `toggleAll` selects all when not all are selected, and clears all when they are.
  - BulkBar renders nothing at 0, and otherwise shows the count text and the buttons in order.
- [ ] GREEN, then commit.

### Task 7: Policy store, turn on/off and remove

**Files:**
- Modify: `src/lib/allPolicies.ts`
- Test: `src/lib/allPolicies.test.ts` (new or extended)

**Interfaces:**
- `setPoliciesEnabled(ids: string[], enabled: boolean)` and `removePolicies(ids: string[])`. Both are session overrides applied inside `useAllPolicies` after every source is merged.
- Export the pure `applyOverrides(list, overrides)` for tests.

- [ ] RED: `applyOverrides` turns off and removes the right rows, and leaves the others untouched.
- [ ] GREEN, then commit.

### Task 8: All policies under IDP

**Files:**
- Modify: `src/pages/policies/AllPolicies.tsx`
- Test: `src/pages/policies/AllPolicies.test.tsx` (new, pure helpers plus static render in a MemoryRouter)

Under IDP, the page renders:
1. PageHeader. It has no back crumb, because the page is top level.
2. PageBar.
   - Left: search (240px), then the Type, Platform and Status filters at `w-40`, then Clear filters when filtered.
   - Right: the "Create policy" solid button, last.
3. The table.
   - A checkbox column first, centred, with header select-all on the visible page.
   - Name, Type, Platforms, Assigned to, Status, Last changed.
   - A ⋯ RowMenu column, centred, replacing the arrow. It offers Open, Turn on or Turn off, and Delete (danger).
4. The Pager.
5. The BulkBar: Turn on, Turn off, Delete. Delete opens an AlertDialog, "Delete {n} policies?", with two equal-width buttons, Cancel and Delete.
6. Empty: EmptyState. Filtered to nothing: NoMatches.

Under Current, the page is unchanged.
- The "N policies" count moves into the pager range under IDP (each number appears once per view).

- [ ] Pin the Current static markup of the page with sample data.
- [ ] RED:
  - Under IDP (render with `data-look` stubbed through the `useIsIdp` mock), there is a `page-bar` slot, a checkbox header, a RowMenu trigger per row, and a Pager.
  - There is no ArrowRight column.
  - Under Current, the markup equals the snapshot.
- [ ] GREEN, then commit.

### Task 9: Browser proof and gate

- [ ] Current pixel identity: 18 views compared with the commit before Phase 3a (`d56f5ab`) at 1280×768, using the Phase 2 runner. Expect 0 differences.
- [ ] IDP screenshots: All policies (sample data and a new tenant), with 2 selected, a filter with no matches, page 2 at size 10, a device detail head with the back arrow, and the rail's active edge.
- [ ] Keyboard: Esc clears the selection, the RowMenu opens with Enter, and Tab order follows bar, then table, then pager.
- [ ] Gate passes.
