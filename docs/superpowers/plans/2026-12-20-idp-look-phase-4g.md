# IDP Look Phase 4g: People, Reports and Audit log. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the eight People and Reports screens use the IDP list and form patterns from 4a–4f. Current stays byte-identical.

| Screen | File | Kind |
|---|---|---|
| Users | `src/pages/people/Users.tsx` | list (180 seed rows) + side sheet |
| User groups | `src/pages/people/UserGroups.tsx` | list (6 rows) |
| Directory | `src/pages/people/DirectorySources.tsx` | cards |
| Report library | `src/pages/reports/ReportLibrary.tsx` | card grid by area |
| Report view | `src/pages/reports/ReportView.tsx` | tiles, bar chart, table capped at 25 |
| Scheduled reports | `src/pages/reports/ScheduledReports.tsx` | list (6 rows) + raw ⋯ menu |
| Schedule a report | `src/pages/reports/ScheduleReport.tsx` | 4-step form |
| Audit log | `src/pages/reports/AuditLog.tsx` | list (40 rows) + side sheet |

**Architecture:** inline `idp:` classes and `useIsIdp()` branches, as in 4e/4f. No new shared component. Parts used: `PageBar`, `FilterSelect`, `RowMenu`, `Pager`, `PagerStack`, `NoMatches`, `EmptyState compact` (`components/common`); `usePaging`, `resetKeyOf` (`lib/paging`); `IDP_CHOICE_ON/OFF`, `IDP_FOCUS`, `IDP_PILL` (`components/ui/look`). The Schedule form follows `src/pages/policies/CreatePolicy.tsx` under IDP (bare Stepper, no Card around it).

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §6, §7 (row "People, Reports, Audit log, Settings": same list and form patterns), §8.

## Owner decisions

- **Scope (20 Dec 2026):** People, Reports and Audit log. Settings and Getting started are Phase 4h.
- **Carried from 4e (20 Dec 2026), applied the same way here:**
  - Lists page at 25 with the shared Pager and return to page 1 when what narrows them changes. Current keeps showing every row.
  - Red only for errors, failures and Critical. High, Medium and Low risk or severity become a grey scale (`gray-500/400/300`); the word carries the level. Success-type dots (Healthy, Delivered, Pass, Sanctioned, Low-risk "OK") become brand. Status badges from `components/common` keep their colours.
  - Cards flat (`idp:shadow-none`), banners `idp:rounded-lg idp:border-border-subtle`.
- **Brand plus grey, no per-section hues** (standing): directory source dots (Azure AD brand, Google green, Local grey) become brand for a directory and grey for Local.

## Global Constraints

- **Current is pixel-identical:** only `idp:` classes, tokens, or `useIsIdp()` branches. Attributes that change markup (e.g. `data-slot`) are set under IDP only (4f ruling).
- **One solid button per view.** Tables left-aligned, only the action column centred. Inline status is dot + label; pills have no dot. Tabs carry no counts. Search fields under IDP are `w-60` in a `PageBar`. No result-count lines under IDP ("N users", "N entries", "Showing 25 of N rows").
- **Open-arrow action columns stay** (Users, User groups, Audit log): they navigate, they are not menus. Their header gets an sr-only label under IDP if it has visible text today.
- **Wording unchanged** unless a step says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`; lint warnings stay at 31.
- **Tests:** the 4e/4f pattern: `vi.hoisted` env, mock `useIsIdp` (`@/lib/look`) and `useEmptyTenant` (`@/lib/designVariant`), `MemoryRouter` (+ `TooltipProvider` for ReportView). Stores without a server snapshot (`useScheduledReports`, `useAllPolicies`) need the `useSyncExternalStore` shim used in `src/pages/cloudApps/CloudAppsOverview.test.tsx`. Pin Current with `currentMarkup()` and normalise `radix-_R_…_` ids. Paging past one page goes in `src/pages/paging-idp.test.tsx` style (grow a seed through a mock). After runs, `git checkout -- ':(glob)src/**/__snapshots__/*.snap'`.
- **Never push** without the owner's word.

## Review Focus

1. **Paging resets and URL state.** Users and Audit log keep filters in the URL (`q`, `department`, `source`, `who`, `range`, `group`); the reset key must cover each, and opening a row's sheet (`?id=`) must **not** reset the page.
2. **Audit log range.** The default range is 30 days, not "any"; `FilterSelect`'s "Any" must map to the page's "All time" value both ways, as Status did in 4f.
3. **One solid button** per view in every state, including empty tenants (Users and User groups "Connect a directory", Report view "Enroll devices", Audit log "Create policy") and each step of the Schedule form.
4. **Report view colours:** Critical, Failed and Fail stay red; nothing else red, amber or green under IDP, including the bar chart.
5. **Current identity** on all eight routes, empty and sample tenants, with a sheet open on Users and Audit log, and on every Schedule step.

---

### Task 0: Base

Branch `claude/idp-look-phase-4g` from `main` at `783722b`.

### Task 1: Pin today's look

- [ ] Create a test file next to each page. Pins (Current): Users (sample, empty, `?id=<first user>`), User groups (sample, empty), Directory, Report library, Report view (one report per data source: devices, incidents, cloud apps, findings, plus "not found"), Scheduled reports (sample, empty), Schedule report step 0 (`?report=<id>` and none), Audit log (sample, empty, `?id=<first entry>`).
- [ ] Run the new files. Expected: pass; no `idp:` in the snapshots.
- [ ] Commit "Pin People, Reports and Audit log Current markup".

### Task 2: Users and User groups

- [ ] Tests (RED), IDP: a PageBar with search `w-60` (placeholder fits), Department and Source as `FilterSelect`; the group chip stays; no "N users"/"N groups" line; table card flat; pager present; with 30+ users page 1 shows 25 rows (`paging-idp.test.tsx`); `?id=` does not change the page key; source dots brand/grey; the open-incidents dot grey (`idp:bg-gray-500`); empty-tenant EmptyState compact with one solid; no-match uses `NoMatches` (noun "users"/"groups").
- [ ] Code: per Global Constraints; reset key `resetKeyOf(q, department, source, group)`; `SOURCE_DOT`/`SOURCE_META` gain `idp:` classes in `src/data/people.ts`; the Users sheet sections get `idp:border-border-subtle` where they draw rules.
- [ ] Commit "People lists under IDP: page bar, pager, brand and grey dots".

### Task 3: Directory

- [ ] Tests (RED), IDP: source cards flat; `SYNC_DOT` Healthy brand, Warnings `idp:bg-gray-500`, Failed red unchanged; the sync banner and empty-tenant note `idp:rounded-lg idp:border-border-subtle`; no solid button.
- [ ] Code as tested (`SYNC_DOT` in `src/data/people.ts`).
- [ ] Commit "Directory under IDP: flat cards, brand Healthy".

### Task 4: Report library and Report view

- [ ] Tests (RED), IDP:
  - Library: a PageBar holds the search (`w-60`) and the two outline header actions stay in the head; cards flat; `NoMatches` (noun "reports") on no match.
  - View: one solid ("Schedule") with data and one ("Enroll devices") when empty; tiles unchanged (SummaryCard is IDP-aware); chart card flat; risk/severity dots follow the 4e scale (Critical/Failed/Fail red, others grey, success brand) in table cells and chart bars; the table pages at 25 with the shared Pager instead of the "Showing 25 of N rows" line (Current keeps the cap and the line).
- [ ] Code: the dot maps (`RISK_DOT`, `SEVERITY_DOT`, inline dots in `build()`) gain `idp:` classes; under IDP slice with `usePaging(rows.length, { resetKey: reportId })`.
- [ ] Commit "Reports under IDP: page bar, flat cards, grey scale, paged report table".

### Task 5: Scheduled reports and Schedule a report

- [ ] Tests (RED), IDP:
  - List: PageBar search; no "N schedules" line; `RowMenu` "Actions for {report}" with Pause/Resume and Run now; Delivered dot brand, Failed red, Not run yet grey; status banners `idp:rounded-lg idp:border-border-subtle`; just-created row highlight kept; pager; `NoMatches`; one solid ("Schedule report").
  - Form: Stepper not wrapped in a Card under IDP; report choice cards use `IDP_CHOICE_ON`/`IDP_CHOICE_OFF` + `IDP_FOCUS`; step cards flat; suggestion pills `data-slot="pill"` + `IDP_PILL` under IDP; one solid per step (footer is portalled: assert on the rendered steps' own buttons and test the footer's variant choice where reachable).
- [ ] Code as tested; the Stepper branch copies `CreatePolicy.tsx` 270-272.
- [ ] Commit "Scheduled reports under IDP: row menu, pager, brand Delivered; schedule form on IDP choices".

### Task 6: Audit log

- [ ] Tests (RED), IDP: PageBar with search `w-60`, Who, Source and Date range as `FilterSelect` (Date range "Any" ↔ the page's "All time" value; default stays 30 days); no "N entries" line; table flat; pager (with `range=any`, 40 rows → 25 on page 1 and "1–25 of 40"); `?id=` keeps the page; empty-tenant compact EmptyState with one solid; `NoMatches` (noun "entries").
- [ ] Code as tested.
- [ ] Commit "Audit log under IDP: page bar, filters, pager".

### Task 7: Check and review

- [ ] Browser, Current: strip `idp:` and compare computed styles on all eight routes (sample and empty tenant, sheets open, each Schedule step). Expected: 0 differences.
- [ ] Browser, IDP: Review Focus 1–4 by hand (page 2 then filter → page 1; open a sheet on page 2 → stays on page 2; Date range Any ↔ 30 days; one solid per view; report colours). Restore localStorage.
- [ ] Gate. Expected: all pass, 31 lint warnings.
- [ ] Fresh Opus review; one test-first fix pass.
