# IDP Look Phase 4e: Cloud apps, Findings and Scan jobs. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the three list screens of this phase use the Phase 3/4a list pattern: page bar, tabs without counts, ⋯ row menu, shared pager at 25, no-match state, IDP table header. The three screens are Cloud apps (`/cloud-apps`), Findings (`/data-discovery/results`) and Scan jobs (`/data-discovery/scans`).

**Architecture:**
- Each screen gets inline `idp ?` branches, as DevicesList did in 4b. The Current markup stays byte-identical.
- Classes shared with other Data screens change in `components/v2/tables.tsx` by `idp:` classes only.
- No new shared component. Everything used exists in `components/common` (PageBar, FilterTabs, FilterSelect, RowMenu, Pager, PagerStack, NoMatches, EmptyState) and `lib/paging.ts` (`usePaging`, `resetKeyOf`).

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md`:
- §6: PageBar, FilterTabs, RowMenu, Pager, NoMatches, table, pills.
- §7: the "Cloud apps, Data" row.
- §8: Phase 4 ("then the rest").

## Owner decisions (20 Dec 2026)

- **Scope:** Cloud apps, Findings and Scan jobs. Data overview (`Dashboard.tsx`) and Sources (`SourcesCatalog.tsx`) are Phase 4f. Source detail, the Configure wizard and the Data policy pages come later.
- **Paging:** under IDP these lists page at 25 rows with the shared Pager and go back to page 1 when what narrows them changes. Current keeps showing every row.
- **Risk colour (Cloud apps):**
  - Critical keeps red: it is an alert.
  - High, Medium and Low become a grey scale; the word carries the level.
  - Decision dots: Sanctioned brand, Blocked foreground (dark), Not reviewed grey (as today).
- **Source cards go flat under IDP** (border on hover, no lift or glow). Recorded here for 4f; nothing in this phase touches them.

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and grey. Red for errors, failures and Critical risk only. Amber only as a notice tint (the Public exposure pill stays amber). One solid blue button per view.
- **Tables:** left-aligned. Only the action column is centred. Never `text-right` (CLAUDE.md).
- **Status:** inline status is a dot and a label. Pills have no dot (`data-slot="pill"` + `IDP_PILL`).
- **Tabs carry no counts** under IDP.
- **Search fields under IDP are `w-60`**, and the placeholder must fit that width (4a ruling).
- **Wording:** light only, sentence case, buttons are verbs, no "AI". Copy is unchanged unless a step says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`.
- **Tests:**
  - Mock pattern as in `src/pages/devices/DevicesList.test.tsx`: a `vi.hoisted` env, mocks of `useIsIdp` (`@/lib/look`) and `useEmptyTenant` (`@/lib/designVariant`), then a top-level `await import`.
  - Findings and Scan jobs read `useDataDiscovery()` (`src/store/DataDiscoveryContext.tsx:217`). Render inside `DataDiscoveryProvider` (same file, line 58) and a `MemoryRouter`.
  - Pin Current with `currentMarkup()` (`@/lib/classes.test-utils`) and normalise `radix-_R_…_` ids.
  - After a test run, `git checkout -- ':(glob)src/**/__snapshots__/*.snap'` undoes the line-ending rewrites.
- **Edits** keep each file's line endings (the Edit tool, or Python with `newline=''`).
- **Merging:** never push. Push to `main` only when the owner says so.

## Review Focus

1. **Paging resets to page 1** when what narrows the list changes:
   - Cloud apps: decision tab, search, category.
   - Findings: search, any filter select, removing a chip, Clear all, switching tab.
   - Scan jobs: a new scan from Run scan must be visible. The store prepends it (`setScans((prev) => [scan, ...prev])`), and the reset key includes `scans.length`, so the list returns to page 1 with the new row on top.
2. **Cloud apps row menu:** the current decision stays disabled; choosing one updates the row, the tab list and the last-decision banner; Esc closes the menu only.
3. **One solid button per view:** Scan jobs has Run scan only; Cloud apps and Findings have none. The evidence drawer is its own view and is not counted.
4. **Colour under IDP:** on Cloud apps, red appears only on Critical; Sanctioned and "Connected" are brand, not green. On Findings the Acknowledged pill is brand, not green.
5. **Current identity** on all three routes, for both tenant datasets, in table and cards views of Scan jobs and both Findings tabs. The just-run row's brand ring on Scan jobs still shows for 2.5 s in both looks.

---

### Task 0: Base

- [ ] Branch `claude/idp-look-phase-4e` from `main` (`5181bd5`, after Phase 4d).
- [ ] Workspace and ledger as in 4d. Pre-flight: Tasks 3–5 consume Task 2's table classes and dot maps.

### Task 1: Pin the Current markup

**Files:**
- Create: `src/pages/cloudApps/CloudAppsOverview.test.tsx`
- Create: `src/pages/v2/Results.test.tsx`
- Create: `src/pages/v2/ScanJobs.test.tsx`

Steps:
- [ ] Pins (`currentMarkup`, snapshot):
  - Cloud apps: sample tenant (All tab); new tenant; `?decision=Blocked`.
  - Findings: Files tab, no filters; Containers & Buckets tab.
  - Scan jobs: table view; cards view (render with the view state set through the page's toggle default or a test seam, ledgered).
- [ ] Run twice; the second run must write no snapshots.
- [ ] Commit: "Pin Cloud apps, Findings and Scan jobs Current markup".

### Task 2: Shared Data table classes and dots

**Files:**
- Modify: `src/components/v2/tables.tsx`
- Test: `src/components/v2/tables.test.tsx` (new)

**Interfaces (produced):**
- The header rows of `FindingsTable` and `ScopeTable` (`bg-secondary/40 hover:bg-secondary/40`) add `idp:bg-muted idp:hover:bg-muted`, so the IDP header band wins.
- `StatusPill` Acknowledged (`bg-success-50 text-success-700`) adds `idp:bg-brand-50 idp:text-brand-700`.

Steps:
- [ ] **Pin** Current: `FindingsTable` with two seed findings (one Acknowledged), and `ScopeTable` with one scope.
- [ ] **RED, IDP:** the header `<tr>` of each table contains `idp:bg-muted idp:hover:bg-muted`; the Acknowledged pill contains `idp:bg-brand-50 idp:text-brand-700` and keeps `data-slot="pill"`.
- [ ] **GREEN**, run the pins, commit: "Data tables under IDP: header band and a brand Acknowledged pill".

### Task 3: Cloud apps

**Files:**
- Modify: `src/pages/cloudApps/CloudAppsOverview.tsx`
- Test: `CloudAppsOverview.test.tsx`

**Consumes:** `PageBar`, `FilterTabs`, `FilterSelect`, `RowMenu`, `Pager as ListPager`, `PagerStack`, `NoMatches`, `EmptyState`, `usePaging`, `resetKeyOf`.

Steps:
- [ ] **RED, IDP** (`env.idp = true`):
  - **Toolbar:** a `PageBar`. Left: search `w-60` with placeholder "Search apps", `FilterTabs` labelled "Decision" with All · Not reviewed · Sanctioned · Blocked (no counts; still driven by `?decision=`), and `FilterSelect` "Category" `w-44`. The hand-rolled tablist is not rendered.
  - **Dots:** `RISK_DOT` High adds `idp:bg-gray-500`, Medium `idp:bg-gray-400`, Low `idp:bg-gray-300`; Critical unchanged. `DECISION_DOT` Sanctioned adds `idp:bg-brand`, Blocked `idp:bg-foreground`. The "Connected" dot in the side panel adds `idp:bg-brand`. Test: under IDP no element outside a Critical risk cell carries an un-overridden `bg-success-` / `bg-danger-` / `bg-warning-` / `bg-severity-` class.
  - **Row menu:** `RowMenu label="Decide on {name}"` with Sanction, Block uploads (`danger`), Mark not reviewed; the current decision is `disabled`. The action head reads `<span class="sr-only">Actions</span>`; the cell stays `text-center`.
  - **Paging:** `usePaging(rows.length, { resetKey: resetKeyOf(decision, category, q) })` (`rows`, `decision`, `category` and `q` are the page's existing names), `rows` sliced to the page, and `ListPager` under the card inside `PagerStack on={idp}`.
  - **No matches:** `NoMatches noun="apps" query={q} filtered={decision !== ANY || category !== ANY} onClear={…clears decision, category and q}` replaces the third EmptyState. The other two EmptyStates get `compact={idp}`.
  - **Last-decision banner:** `idp:rounded-lg idp:border-border-subtle`.
- [ ] **GREEN**, run the pins, commit: "Cloud apps under IDP: page bar, decision tabs without counts, row menu, pager, grey risk with red for Critical".

### Task 4: Findings

**Files:**
- Modify: `src/pages/v2/Results.tsx`
- Test: `Results.test.tsx`

Steps:
- [ ] **RED, IDP:**
  - **Toolbar:** a `PageBar`. Left: the search `w-60` (the raw `<input>` gets `IDP_FIELD`; today's placeholder "Search files…" fits 240px and stays), then `FindingFilterBar` unchanged. The filter chips get `idp:rounded-md`.
  - **Tabs:** `ui/tabs` already renders IDP line tabs; no change. Test that neither tab label carries a number.
  - **Files tab paging:** `usePaging(filtered.length, { resetKey: resetKeyOf(tab, q, JSON.stringify(chips)) })`; `FindingsTable` gets the page's rows; `ListPager` under the card in `PagerStack on={idp}`; the "Showing N of M findings" line is not rendered under IDP.
  - **Containers & Buckets tab:** not paged (expandable rows, few scopes). Ruling to ledger.
  - **No matches:** `NoMatches noun="findings" query={q} filtered={chips.length > 0} onClear={clearAll}` replaces the EmptyState under IDP.
  - Opening a finding from page 2 opens the drawer on that finding (state is the finding, not an index).
- [ ] **GREEN**, run the pins, commit: "Findings under IDP: page bar, IDP search, pager, no-match state".

### Task 5: Scan jobs

**Files:**
- Modify: `src/pages/v2/ScanJobs.tsx`
- Test: `ScanJobs.test.tsx`

Steps:
- [ ] **RED, IDP:**
  - **Head:** unchanged; Run scan stays the one solid button in the head's actions. No `PageBar`: the page has no search or filters (ruling to ledger). Test: exactly one `data-variant="default"`.
  - **Table header row** (`bg-secondary/40 hover:bg-secondary/40`) adds `idp:bg-muted idp:hover:bg-muted`.
  - **Status:** `ScanStatusBadge` stays dot and label (inline status, §6).
  - **Paging:** `usePaging(scans.length, { resetKey: resetKeyOf(String(scans.length)) })`, applied to both the table and the cards view; `ListPager` inside `PagerStack on={idp}`.
  - **Empty:** the EmptyState gets `compact={idp}`.
  - The just-run ring (`ring-2 ring-brand ring-inset`) is kept.
- [ ] **GREEN**, run the pins, commit: "Scan jobs under IDP: header band, pager, compact empty state".

### Task 6: Check, review, finish

- [ ] **Browser, Current identity:** for each route, both tenants, both Findings tabs and both Scan jobs views: strip `idp:` classes and compare 13 computed properties on every element against the unstripped page. Expect 0 differences. Then the same with the real switch (`uem-look`) and a reload, since `useIsIdp` branches only change on a re-render.
- [ ] **Browser, IDP:** every Review Focus item, reading colours after transitions settle. Restore localStorage afterwards.
- [ ] **Gate**, then revert snapshot line endings.
- [ ] **Final review:** review package plus a fresh Opus reviewer, given the Review Focus and the rulings. One test-first fix pass. List the rulings and deferred minors. Push only when the owner says so.
