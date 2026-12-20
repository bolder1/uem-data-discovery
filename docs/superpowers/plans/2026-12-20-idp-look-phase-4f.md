# IDP Look Phase 4f: Data overview and Sources. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the Data overview (`/data-discovery`, `src/pages/v2/Dashboard.tsx`) and Sources (`/data-discovery/sources`, `src/pages/v2/SourcesCatalog.tsx`) use the IDP surfaces: flat cards, one solid button per view, brand and grey only. Sources also gets the list pattern from 4e: page bar, category tabs, shared no-match state.

**Architecture:**
- Inline `idp:` classes and `useIsIdp()` branches, as in 4e. The Current markup stays byte-identical.
- One shared component changes: `ProviderIcon` (`src/components/common/ProviderIcon.tsx`) loses its category hues under IDP, by `idp:` classes only.
- No new shared component. Everything used exists in `components/common` (PageBar, FilterTabs, FilterSelect, NoMatches) and `components/ui/look.ts` (IDP_FOCUS, IDP_PILL).

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §6 (patterns), §7 ("Cloud apps, Data" row), §8 (Phase 4).

## Owner decisions

- **Scope (20 Dec 2026):** Data overview and Sources. Source detail (`ProviderDetail.tsx`), the Configure wizard and the Data policy pages come later.
- **Source cards go flat under IDP (20 Dec 2026):** border on hover, no lift, no shadow, no glow.
- **Colour is brand plus grey, no per-section hues** (standing rule). So the source icon's category tints (Cloud Storage brand, Database violet, SaaS amber, Endpoint green) become one neutral tile under IDP; the glyph carries the source. This also applies wherever `ProviderIcon` shows under IDP (Scan jobs, Findings, policy drawer).

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and grey. Red for errors and failures only (a failed scan bar stays `bg-danger-200`). Amber only as a notice tint: the Publicly exposed tile, the exposure bar and "Never scanned" stay amber. Status badges (`ScanStatusBadge`, `ConnectionStatusBadge`) keep their colours (4e ruling).
- **One solid button per view.**
- **Tables:** left-aligned; only the action column is centred.
- **Tabs carry no counts. Search fields under IDP are `w-60`.**
- **Wording:** copy unchanged unless a step says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`; lint warnings stay at 31.
- **Tests:** the 4e pattern (`src/pages/v2/ScanJobs.test.tsx`): `vi.hoisted` env, mock `useIsIdp` from `@/lib/look`, render in `MemoryRouter` > `DataDiscoveryProvider` (> `TooltipProvider` where needed), pin Current with `currentMarkup()` and normalise `radix-_R_…_` ids. Afterwards `git checkout -- ':(glob)src/**/__snapshots__/*.snap'`.
- **Never push.** Push to `main` only when the owner says so.

## Review Focus

1. **Dashboard shortcuts still filter Sources.** A shortcut links to `/data-discovery/sources?category=Database`; under IDP the Category tabs must open on Database.
2. **Status filter value mapping.** `FilterSelect` uses `'any'` for "Any status"; the page keeps `'all'`. Choosing Any must show every source, and Clear must reset it.
3. **Flat cards keep a visible keyboard focus.** Under IDP hovering a card changes only its border; tabbing to a card shows the IDP focus ring and does not move it.
4. **One solid button** on the Data overview in all three states: sample data, no policies (the "Create policy" button), and no sources (fresh state).
5. **Current identity** on both routes, both Sources views (Catalog, Connections), and on Scan jobs and Findings where `ProviderIcon` also shows.

---

### Task 0: Base

Branch `claude/idp-look-phase-4f` from `main` at `0800dae`.

### Task 1: Pin today's look

**Files:**
- Create: `src/pages/v2/Dashboard.test.tsx`, `src/pages/v2/SourcesCatalog.test.tsx`, `src/components/common/ProviderIcon.test.tsx`
- Modify: `src/pages/v2/SourcesCatalog.tsx`: add `export` to `CatalogView` and `ConnectionsView` (both components) so the Connections view can be rendered directly; nothing else.

- [ ] Pins (Current, `idp` false): Dashboard with the seed; Sources catalog (`/data-discovery/sources`), Sources with `?category=Database`; `ConnectionsView` with `filters={{ query: '', category: 'all', status: 'all', sort: 'default' }}`; `ProviderIcon` for one provider of each category, with and without `liftOnHover`.
- [ ] Run: `npx vitest run src/pages/v2 src/components/common/ProviderIcon.test.tsx`. Expected: pass; the new snapshots contain no `idp:`.
- [ ] Commit "Pin Data overview, Sources and ProviderIcon Current markup".

### Task 2: Neutral source icons under IDP

**Files:** Modify `src/components/common/ProviderIcon.tsx`; Test `src/components/common/ProviderIcon.test.tsx`.

- [ ] Test (RED): with `idp` markup, every category's tile carries `idp:bg-muted idp:text-foreground`; with `liftOnHover`, it carries `idp:group-hover:bg-brand-50 idp:group-hover:text-brand` and `idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand`.
- [ ] Code: append `idp:bg-muted idp:text-foreground` to each `TINT` value and the hover pair above to each `TINT_HOVER` value. Literal strings only (the file's comment explains why: Tailwind scans literals).
- [ ] Run the test file. Expected: pass; pins unchanged.
- [ ] Commit "Source icons under IDP: one neutral tile, brand on hover".

### Task 3: Data overview

**Files:** Modify `src/pages/v2/Dashboard.tsx`; Test `src/pages/v2/Dashboard.test.tsx`.

- [ ] Tests (RED), `idp` true:
  - every `data-slot="card"` element carries `idp:shadow-none`;
  - exactly one `data-variant="default"` with the seed;
  - with no policies (mock the store's `policies` to `[]`, e.g. by mocking `@/data` `seedPolicies: []`), still exactly one `data-variant="default"`, and "Create policy" renders `data-variant="outline"`;
  - each panel header (`PanelHeader`) carries `idp:border-border-subtle`.
- [ ] Code: `const idp = useIsIdp()` where needed; add `idp:shadow-none` to the seven `<Card className="gap-0 p-0">`; `PanelHeader`'s `border-b` gets `idp:border-border-subtle`; "Create policy" gets `variant={idp ? 'outline' : 'default'}`. Exposure colours, the failed-scan bar and "Never scanned" are unchanged (notice and error).
- [ ] Run `npx vitest run src/pages/v2/Dashboard.test.tsx`. Expected: pass; the pin is unchanged.
- [ ] Commit "Data overview under IDP: flat panels, one solid button".

### Task 4: Sources

**Files:** Modify `src/pages/v2/SourcesCatalog.tsx`; Test `src/pages/v2/SourcesCatalog.test.tsx`.

- [ ] Tests (RED), `idp` true:
  - a `data-slot="page-bar"` holds the search in `<div class="relative w-60">` (placeholder "Search data sources…" kept), Category `FilterTabs` (All, Cloud Storage, Database, SaaS, Endpoint, no counts) and, in the catalog view, a Status `FilterSelect`; the Sort select sits in the bar's right side;
  - `?category=Database` marks the Database tab `aria-pressed="true"`;
  - no "Showing N of M sources" line;
  - every interactive card carries `idp:shadow-none idp:hover:translate-y-0 idp:hover:shadow-none idp:hover:border-foreground/20 idp:focus-visible:translate-y-0 idp:focus-visible:shadow-none`, the glow layers carry `idp:hidden`, and cards carry the IDP focus ring (`IDP_FOCUS`);
  - "N connected" dot is `bg-success-500 idp:bg-brand` and its text `text-success-600 idp:text-foreground`; the "Coming soon" dot gets `idp:bg-gray-400`; the "Soon" pill gets `idp:bg-muted idp:text-muted-foreground` with `data-slot="pill"` and `IDP_PILL`;
  - Connections: the table card carries `idp:shadow-none`, its header row `idp:bg-muted idp:hover:bg-muted`;
  - a search that matches nothing (`?q` is local state, so render `CatalogView`/`ConnectionsView` with `filters.query = 'zzzz'`) shows `NoMatches` ("No sources match “zzzz”", "No connections match “zzzz”"), not the dashed box;
  - no `data-variant="default"`.
- [ ] Code:
  - `const idp = useIsIdp()` in the page and both views.
  - IDP filter bar: `<PageBar left={search w-60, FilterTabs label "Category" value={category} onChange={setCategory} options from CATEGORIES ('all' → "All"), view === 'catalog' && FilterSelect label "Status" value={status === 'all' ? FILTER_ANY : status} onChange={(v) => setStatus(v === FILTER_ANY ? 'all' : v)} options={STATUSES without 'all'}} right={the Sort select as today} />`. No ghost "Clear filters" in the bar under IDP (NoMatches offers the way back). Current keeps today's bar.
  - Hide "Showing N of M sources" and the Connections count line under IDP.
  - Cards: add the IDP classes above to `CARD_SURFACE`/`CARD_INTERACTIVE` and `IDP_FOCUS` to the interactive cards; `idp:hidden` on both `CardGlow` layers; the arrow's `group-hover:translate-x-0.5` gets `idp:group-hover:translate-x-0`.
  - `StatusLine` and the "Soon" pill as tested.
  - Connections: `idp:shadow-none` on the table card; header row `idp:bg-muted idp:hover:bg-muted`.
  - No-match: `idp ? <NoMatches noun="sources" | "connections" query={filters.query} filtered={category/status/sort set} onClear={reset} compact />` in place of the dashed box. `reset` reaches the views as a new optional `onClear` prop.
- [ ] Run `npx vitest run src/pages/v2/SourcesCatalog.test.tsx`. Expected: pass; pins unchanged.
- [ ] Commit "Sources under IDP: page bar, category tabs, flat cards, no-match state".

### Task 5: Check and review

- [ ] Browser, Current: strip `idp:` classes and compare computed styles on `/data-discovery`, `/data-discovery/sources` (both views), `/data-discovery/scans`, `/data-discovery/results`. Expected: 0 differences.
- [ ] Browser, IDP (`uem-look=idp` + reload): Review Focus 1–4 by hand: shortcut → Database tab; Any status shows all; card hover moves nothing and only the border changes; Tab to a card shows the ring; one solid button. Restore localStorage.
- [ ] Gate (Global Constraints). Expected: all pass, 31 lint warnings.
- [ ] Fresh Opus review of the branch; one test-first fix pass.
