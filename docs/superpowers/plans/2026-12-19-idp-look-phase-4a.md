# IDP Look Phase 4a: Home and Incidents. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, Home and the three Incidents screens (inbox, Quarantine, Event explorer) read as IDP screens. They reuse the Phase 3 patterns.

**Architecture:**
- Shared parts (SummaryCard, Stepper, the new FilterTabs) change through `idp:` classes, so every caller follows.
- Home changes by `idp:` classes only.
- Each Incidents screen that changes structure gets an IDP branch behind `useIsIdp()`, as All policies did in 3a (`IdpPolicyList`). The Current markup stays byte-identical.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §6 (SummaryCard, FilterTabs) and §7 (rows for Home and Incidents). The IDP reference is `C:\New folder\IDP Policy Engine\src\brand\`:
- `dashboard/dashboard.css` 238–250 (tile), 928–1035 (stat), 1073–1144 (rows).
- `screens/page-bar.tsx` 51–78 and `screens.css` 735–745 (FilterTabs).
- `kit.css` 1157–1265 (drawer).
- `rebrand.css` 212–218 and 360–375 (pills).

## Owner decisions (19 Dec 2026)

- **Tiles follow the IDP prototype, not §6's "grey card".**
  - White card, 1px border, 12px corners, no shadow.
  - 14px tertiary label over a 28px semibold number.
  - No icon square.
- **Needs attention keeps its rows,** each with a severity dot and word. Under IDP the rows are 52px tall, split by hairlines, with one small action each.
- **Incidents status uses FilterTabs:** Open · New · Investigating · Resolved · All. The tabs have no counts. Source and Severity stay as dropdowns.
- **The inbox gets selection:**
  - Checkboxes on each row.
  - A bulk bar with "Start investigating" and "Mark resolved".
  - A ⋯ row menu with Open, Start investigating, Mark resolved, or Reopen when the incident is resolved.
  - Clicking a row still opens the side panel.
- **Error text may be red.** Validation and failure text only, never decoration.
- **Step discs are darker:** `gray-500` instead of `gray-400`, so the white numerals pass AA (about 4.8:1).

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and gray. Red only for error and failure text. Amber only as the notice tint. One solid blue button per view.
- **Tables:** left-aligned. Only the action column is centred. Never `text-right`.
- **Status:** shown as a dot and a label. Pills have no dot.
- **Wording:** light only, sentence case, buttons are verbs, no "AI".
- **Merging:** never push. Merge into `claude/uem-product-revamp-9b8bc0` only when the owner says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`.
- **Tests:** import modules at the top of the file, or with a top-level `await import` after `vi.mock`, as in `AllPolicies.test.tsx`. Never import inside a test.

## Review Focus

1. **SummaryCard's 9 callers under Current keep their classes.** Under IDP, the hidden icon must not leave a gap, and Home's tile hover still works.
2. **Inbox state:**
   - Selection is per page and resets when the search, tab, filters or page change.
   - A bulk action changes only the selected incidents and then clears the selection.
   - Esc inside the open panel or a menu does not clear the selection.
   - The panel's own buttons still work.
3. **FilterTabs:** the keyboard reaches every tab. The active tab is exposed as `aria-pressed`. The default tab is Open, as the dropdown's default is today.
4. **Sheet width:** under IDP the incident panel uses `--sheet-w` (560px). Under Current it stays at 512px.
5. **One solid button per view on Home,** for both a new tenant and an established one.

---

### Task 1: Darker step discs — done in the revamp worktree, skip

The parent session made this change in the revamp worktree: `idp:bg-gray-400` becomes `idp:bg-gray-500` in `Stepper.tsx` and `Stepper.test.tsx`, measuring 4.69:1. It is uncommitted, awaiting the owner's OK.

**Do not touch these two files on this branch.** Do not merge into the revamp worktree, and do not reset those files there, until the parent session confirms the change is committed.

### Task 2: SummaryCard as the IDP stat tile

**Files:**
- Modify: `src/components/common/SummaryCard.tsx`
- Test: `SummaryCard.test.tsx` (new)

- [ ] **Pin:** snapshot the Current markup with `withoutIdp` applied, both with and without `hint`. Commit.
- [ ] **RED, IDP:**
  - Card: `idp:rounded-xl idp:shadow-none idp:border-border idp:gap-0`.
  - Label: `idp:text-sm idp:font-normal idp:text-text-tertiary`.
  - Value: `idp:text-[28px] idp:leading-tight idp:tabular-nums`.
  - Hint: `idp:text-[13px] idp:text-text-tertiary`.
  - Icon box: `idp:hidden`.
- [ ] **GREEN**, then commit.

### Task 3: FilterTabs

**Files:**
- Create: `src/components/common/FilterTabs.tsx`, exported from `index.ts`
- Test: `formParts.test.tsx`

**Interface:**
- Signature: `FilterTabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void })`.
- Renders `div role="group" aria-label={label}` with `flex gap-0.5`.
- Each option is a `button type="button" aria-pressed` with `h-(--ctl-sm) rounded-md px-3 text-sm text-text-tertiary hover:text-foreground`.
- The active button adds `bg-brand-50 text-brand-700 font-medium`.
- It is used only inside IDP branches, so it needs no `idp:` prefix.

- [ ] **RED:**
  - `role=group` carries the label.
  - One button per option.
  - Only the active button has `aria-pressed="true"` and the brand classes.
- [ ] **GREEN**, then commit.

### Task 4: Home under IDP (classes only)

**Files:**
- Modify: `src/pages/home/Home.tsx`
- Test: `src/pages/home/Home.test.tsx` (new). Use `MemoryRouter`. Mock `useEmptyTenant` with `vi.hoisted`, for both the sample tenant and the new tenant.

- [ ] **Pin:** snapshot the Current markup for the sample tenant and the new tenant. Commit.
- [ ] **RED, IDP:**
  - `SectionTitle`'s h2 is `idp:text-base`.
  - Needs attention and Recent activity rows carry `idp:min-h-13 idp:py-3`.
  - Their lists carry `idp:divide-border-subtle`.
  - The setup checklist's "Start" and "Get started" buttons are `idp:` outline: under IDP they carry the outline classes from `buttonVariants({ variant: 'outline' })`, prefixed with `idp:`. The single solid button is the new tenant's "Next step". An established tenant has no solid button.
  - Both EmptyStates pass `compact` under IDP only. Use `useIsIdp()` and a prop, because `compact` changes padding.
- [ ] **GREEN**, then commit.

### Task 5: Inbox status helpers

**Files:**
- Create: `src/lib/incidentInbox.ts`
- Test: `incidentInbox.test.ts`

**Interface:**
- `setIncidentStatus(list: Incident[], ids: string[], status: IncidentStatus): Incident[]` changes only the incidents whose id is in `ids`.
- `STATUS_TABS = [{value:'open',label:'Open'},{value:'New',…},{value:'Investigating',…},{value:'Resolved',…},{value:'any',label:'All'}]`. These match the dropdown's values, so `?status=` URLs keep working.

- [ ] **RED:**
  - Only the listed ids change.
  - Other fields are untouched.
  - An empty `ids` returns an equal list.
  - The tab values equal the dropdown values.
- [ ] **GREEN**, then commit.

### Task 6: Incidents inbox under IDP

**Files:**
- Modify: `src/pages/incidents/IncidentsInbox.tsx`
- Test: `IncidentsInbox.test.tsx` (new; mock `useIsIdp` and `useEmptyTenant`)

`if (idp) return <IdpIncidentList …/>`. The list has:
- **PageBar:** search `w-60`; `FilterTabs` for status; Source and Severity as `FilterSelect`-style selects at `w-40`. The `FilterSelect` from `AllPolicies.tsx` moves to `common/FilterSelect.tsx`, exported, and AllPolicies imports it from there.
- **Status line** for notices, such as "3 incidents marked resolved."
- **Table:**
  - A left-aligned checkbox column with select-all for the page.
  - Severity (dot and word), Incident, Source, User or location, Status, When.
  - A centred `RowMenu`: Open, Start investigating, Mark resolved, or Reopen when resolved.
  - Clicking a row opens the panel.
  - The status pill gets `data-slot="pill"` plus `IDP_PILL`.
- **Pager** using `usePaging(total, { resetKey: resetKeyOf(q, status, source, severity) })`.
- **Empty states:** `EmptyState compact` for a new tenant or when everything is resolved, and `NoMatches` for a search or filter with no results.
- **BulkBar:** "Start investigating" and "Mark resolved". Each calls `setIncidentStatus`, clears the selection and sets the notice.
- **IncidentPanel:**
  - `SheetContent` gets `idp:sm:max-w-(--sheet-w)` in addition to `sm:max-w-lg`.
  - The title gets `idp:text-base` in addition to `text-lg`.
  - Both looks use the same panel.

- [ ] **Pin:** snapshot the Current list and the Current no-match state. Commit.
- [ ] **RED, IDP:**
  - The PageBar holds the status `role=group` with Open pressed by default.
  - Every row has a checkbox and a row menu.
  - There is no arrow column.
  - The pager shows "1–" and the total.
  - `?q=zzz` shows the `NoMatches` text.
  - The panel classes include `idp:sm:max-w-(--sheet-w)`.
  - The Current markup equals the pin.
- [ ] **GREEN**, then commit.

### Task 7: Quarantine and Event explorer under IDP

**Files:**
- Modify: `src/pages/incidents/Quarantine.tsx`, `EventExplorer.tsx`
- Test: `Quarantine.test.tsx`, `EventExplorer.test.tsx` (new)

**Quarantine IDP branch:**
- PageBar with search, Type and Policy selects.
- The hand-built ⋯ dropdown becomes `RowMenu`: Release, and Delete permanently as the danger item.
- Pager, NoMatches, and `EmptyState compact`.
- The tiles come from Task 2.

**Event explorer IDP branch:**
- PageBar with the monospace search, Source and Time range.
- The histogram card is unchanged.
- The table uses Pager with 25 rows a page, and NoMatches.

- [ ] **Pin** each Current screen, then commit.
- [ ] **RED, IDP:** the PageBar is present, there is a row menu on Quarantine, a pager on both, NoMatches on `?q=zzz`, and the Current markup equals the pin.
- [ ] **GREEN**, then commit.

### Task 8: Browser proof and gate

- [ ] **Current identity:** the 22 views from Phase 3b, with Welcome's opacity noted, compared against the merged head this plan starts from. Expect 0 differences.
- [ ] **IDP screenshots, sample tenant:** Home, the inbox (tab switch, select 2 incidents and mark them resolved, open the panel at 560px), Quarantine (row menu), Event explorer.
- [ ] **IDP screenshots, new tenant:** Home (one solid button), and the inbox empty state.
- [ ] **Gate** passes, then a final Opus review.
