# IDP Look Phase 4b: Devices. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the four Devices list screens use the Phase 3/4a list pattern, and the device page's head reads as an IDP head:
- the four lists are All devices, Device groups, Patches and Device activity;
- the list pattern is page bar, ⋯ row menu, pager, bulk bar and no-match state.

**Architecture:**
- Each list screen gets inline `idp ?` branches, as Quarantine and Event explorer did in 4a. The Current markup stays byte-identical.
- The two clickable count strips (All devices, Device activity) change by `idp:` classes only, through shared class groups in `ui/look.ts`.
- The device page changes by `idp:` classes in `DeviceHero` only. The contents of its tabs are out of scope.

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md`:
- §6: PageBar, RowMenu, Pager, BulkBar, NoMatches, tabs, pills.
- §7: the "Devices" row.
- §8: Phase 4 order.

IDP reference: `C:\New folder\IDP Policy Engine\src\brand\dashboard\dashboard.css` 928–1035 (stat tile), as used for SummaryCard in 4a.

## Owner decisions (20 Dec 2026)

- **Scope:**
  - The four Devices lists, plus the device page head. The device page's tab contents keep tokens only, so the stakeholder brief for that page is not reopened.
  - Enroll waits for 4c.
- **Count strips stay clickable filters.** All devices (Not compliant · At risk · Not checked in · Compliant) and Device activity (Need follow-up · In flight · Done · All commands) are restyled as IDP stat tiles:
  - a quiet label over a 28px number;
  - still buttons with `aria-pressed`;
  - the chosen tile tinted brand.
- **All devices uses the shared bulk bar:**
  - Actions: Sync, Lock, Restart, Add to group.
  - Selection is per page and resets when the view changes, as in the inbox.
- **"Need follow-up" is not red under IDP.** Its number uses the same colour as the other tiles. Failed rows keep their red error text.

## Global Constraints

- **Current is pixel-identical.** Every change is an `idp:` class, a token, or a `useIsIdp()` branch.
- **Colour:** brand and gray. Red only for error and failure text. Amber only as the notice tint. One solid blue button per view.
- **Tables:** left-aligned. Only the action column is centred. Never `text-right`.
- **Status:** shown as a dot and a label. Pills have no dot.
- **Wording:** light only, sentence case, buttons are verbs, no "AI".
- **Merging:** never push. Merge into `claude/uem-product-revamp-9b8bc0` only when the owner says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`.
- **Tests:**
  - Mock pattern as in `IncidentsInbox.test.tsx`: `vi.hoisted` env, mocks of `useIsIdp` and `useEmptyTenant`, then a top-level `await import`.
  - Pin Current with `currentMarkup()`, and normalise `radix-_R_…_` ids as in `Quarantine.test.tsx`.
  - After a test run, `git checkout -- src` undoes the snapshot line-ending rewrites.
- **Search fields under IDP are `w-60`.** The placeholder must fit in that width (4a ruling).

## Review Focus

1. **All devices selection:**
   - Selection is per page and resets when the platform tab, search, count tile, Device type, Filter popover or page changes.
   - A bulk action reports only the visible ticked devices and then clears the selection.
   - Esc inside a row menu, the Filter popover or the Columns sheet does not clear the selection.
2. **Count tiles stay filters.**
   - Each is a `button` with `aria-pressed`.
   - Clicking the chosen tile again clears it on All devices (today's behaviour). On Device activity, "All commands" is the clear state.
   - The chosen tile keeps its brand border on hover.
3. **Paging:**
   - Under IDP the lists page at 25 rows with the shared Pager.
   - A changed filter, or a platform switch through `?os=`, returns to page 1.
   - Under Current, All devices keeps 10 rows and Activity keeps 15, each with `apps/Pager`.
4. **Patches row menu:**
   - "Deploy now" stays disabled while deploying.
   - "Schedule for next window (22:00)" stays disabled unless the patch is missing.
   - The shared RowMenu must carry `disabled`.
5. **Current identity** on all six Devices routes, for both tenants. This includes Patches after its local `FilterSelect` is swapped for the shared one.

---

### Task 0: Start from the merged revamp branch

- [ ] Fast-forward to `claude/uem-product-revamp-9b8bc0` once the parent session has committed the Create policy snapshot (`idp:bg-gray-400` → `gray-500`).
  - Until then, two Create policy pin tests fail on this branch. Do not touch that snapshot here.
  - Record the failures in the ledger as known, and keep going.
- [ ] Workspace and ledger as in 4a.

### Task 1: Shared pieces

**Files:**
- Modify: `src/components/ui/look.ts`
- Modify: `src/components/common/RowMenu.tsx`
- Test: `formParts.test.tsx`

**Interfaces (produced):**
- `IDP_FILTER_TILE` = `idp:flex-col idp:items-start idp:justify-start idp:gap-1 idp:rounded-xl idp:border-border idp:bg-card idp:px-5 idp:py-4 idp:hover:border-foreground/20`.
- `IDP_FILTER_TILE_ON` = `idp:border-brand idp:bg-brand-50 idp:hover:border-brand`.
- `IDP_TILE_LABEL` = `idp:text-sm idp:font-normal idp:text-text-tertiary`.
- `IDP_TILE_VALUE` = `idp:text-[28px] idp:leading-tight idp:font-semibold idp:text-foreground`.
  - These are the 4a SummaryCard values.
  - `idp:text-foreground` (specificity 0,2,0) also beats a tone class such as `text-danger-600`.
- `RowMenuItem` gains `disabled?: boolean`, passed to `DropdownMenuItem`.

Steps:
- [ ] **RED:** a RowMenu item with `disabled: true` renders `data-disabled`. A test fails today. Commit.
- [ ] **GREEN:** add the field. Run the suite, commit.

### Task 2: All devices: tiles, tabs, page bar, pager, no matches

**Files:**
- Modify: `src/pages/devices/DevicesList.tsx`
- Test: `src/pages/devices/DevicesList.test.tsx` (new)

**Consumes:**
- From Task 1: the tile class groups.
- Shared parts: `PageBar`, `Pager`, `PagerStack`, `usePaging`, `resetKeyOf`, `NoMatches`.

Steps:
- [ ] **Pin** Current: the iOS tab and the macOS tab (`?os=macos`), at the default view. Commit.
- [ ] **RED, IDP:**
  - **Health tiles:**
    - Each button gets `IDP_FILTER_TILE`, plus `IDP_FILTER_TILE_ON` when chosen.
    - Label span: `IDP_TILE_LABEL`. It keeps its StatusDot: a dot and a label, no pill.
    - Count: `IDP_TILE_VALUE`.
  - **Platform tabs:** the count span gets `idp:hidden`. §6 says tabs show no counts.
  - **Toolbar:** a `PageBar`.
    - Left: search `w-60` with placeholder "Search devices", the Device type select `w-40`, and the Filter popover button.
    - Right: Columns.
    - "Clear all" is not shown. `NoMatches` clears instead, as the 4a ruling.
  - **Table:**
    - The action header reads `<span class="sr-only">Actions</span>`.
    - The row menu is unchanged. Its grouped catalogue is richer than the shared RowMenu, and its trigger already uses the same vertical ellipsis.
  - **Device-group chips:** `idp:rounded-md`.
  - **Paging:**
    - `usePaging(visible.length, { resetKey: resetKeyOf(tab, query, health, deviceType, JSON.stringify(filters)) })`.
    - The shared `Pager` sits under the card inside `PagerStack`, at 25 rows.
    - `apps/Pager` is not rendered.
  - **No matches:** `NoMatches noun="devices"`. Its Clear resets the search, the tile, Device type and the filters.
- [ ] **GREEN**, then commit.
- [ ] Ledger rulings:
  - Platform-tab counts are hidden. The cost: a total no longer shows before the click; the tiles still show counts.
  - The row menu is kept.
  - The Lost Mode tag keeps its red tint and gets `IDP_PILL` with `data-slot="pill"`. It is an alert state the stakeholders rely on.

### Task 3: All devices: selection and bulk bar

**Files:**
- Modify: `src/pages/devices/DevicesList.tsx`
- Test: `DevicesList.test.tsx`

**Consumes:** `useSelection`, `BulkBar`, and the paging from Task 2.

Steps:
- [ ] **RED, IDP:**
  - **Bulk bar:** the inline brand bar is not rendered. With a selection, `BulkBar` shows these actions:
    - Sync, Lock and Restart. Each one's notice reads "`{Action}` sent to N devices. Runs on each device's next check-in.", and then the selection clears.
    - Add to group. Its notice reads "Add to group is not in this prototype yet." The selection stays.
  - **Checkboxes:**
    - The header checkbox's label is "Select all devices on this page".
    - The row checkboxes come from `useSelection(pageRows ids)`.
  - **Reset:** the selection resets during render when `resetKey:page:size` changes, as in 4a.
  - Tests check the labels and the bar's actions, using a selection seeded through a test-only initial set.
  - If seeding is not possible without a test hook in production code, test the reset key with a pure helper in `src/lib/devicesList.ts`, as `bulkActions` was tested in 4a. Record that as a ruling.
- [ ] **GREEN**, then commit.

### Task 4: Device groups

**Files:**
- Modify: `src/pages/devices/DeviceGroups.tsx`
- Test: `DeviceGroups.test.tsx` (new)

Steps:
- [ ] **Pin** Current for these states, then commit:
  - sample tenant;
  - new tenant (no groups);
  - `?q=zzz` (no match).
- [ ] **RED, IDP:**
  - **PageBar:**
    - Search `w-60` with placeholder "Search groups".
    - The shared `FilterSelect` for Type, `w-40`. Its options keep their counts, e.g. "Smart (6)".
    - The "N groups" count and "Clear filters" are not shown; the pager and `NoMatches` cover them.
  - **Row menu:** the shared `RowMenu` (label "Actions for {name}") with these items, each navigating:
    - View devices;
    - See policies;
    - Duplicate.
  - **Table:** sr-only action header.
  - **Paging:** `Pager` inside `PagerStack`, at 25 rows.
  - **Empty and no-match states:**
    - No groups: a compact `EmptyState` that keeps the Create group button.
    - Filtered: `NoMatches noun="groups"`.
- [ ] **GREEN**, then commit.

### Task 5: Patches

**Files:**
- Modify: `src/pages/devices/Patches.tsx`
- Test: `Patches.test.tsx` (new)

Steps:
- [ ] **Pin** Current for these states:
  - sample tenant;
  - new tenant;
  - `?severity=Critical`;
  - `?q=zzz`.
- [ ] **Refactor under the pin:** replace the local `FilterSelect` with the shared one, passing `className="h-9 w-40"`.
  - The pins must stay green.
  - If they don't, keep the local one and record a ruling.
  - Commit.
- [ ] **RED, IDP:**
  - **PageBar:**
    - Search `w-60` with placeholder "Search updates".
    - Severity and Platform selects.
    - The count and Clear filters are not shown.
  - **Row menu:** the shared `RowMenu` with these items:
    - "Deploy now", `disabled` while the patch is deploying;
    - "Schedule for next window (22:00)", `disabled` unless the patch is missing.
  - **Table:** sr-only action header.
  - **Paging:** `Pager` inside `PagerStack`, at 25 rows.
  - **Empty and no-match states:**
    - Compact empty states.
    - `NoMatches noun="updates"`.
- [ ] **GREEN**, then commit.

### Task 6: Device activity

**Files:**
- Modify: `src/pages/devices/DeviceActivityPage.tsx`
- Test: `DeviceActivityPage.test.tsx` (new)

Steps:
- [ ] **Pin** Current for these states:
  - default;
  - `?device=<first device id>`.
- [ ] **RED, IDP:**
  - **Tiles:**
    - `IDP_FILTER_TILE` on each tile, plus `_ON` when chosen.
    - Label: `IDP_TILE_LABEL`.
    - Number: `IDP_TILE_VALUE`, so "Need follow-up" is not red.
  - **PageBar:**
    - Search `w-60` with placeholder "Search activity".
    - The Platform and Sent by selects are kept as plain selects. Their "All platforms" and "Anyone" labels don't fit `FilterSelect`'s "Any …", as with 4a's Time range ruling.
  - **Status pill:** `data-slot="pill"` plus `IDP_PILL`.
  - **Paging:**
    - The shared `Pager` at 25 rows, inside `PagerStack`.
    - An opened row stays open across a size change only if it is still on the page. Otherwise it closes.
  - **No matches:** `NoMatches noun="commands"`, which resets search, tile, platform and person.
- [ ] **GREEN**, then commit.
- [ ] **Ledger ruling:** "Stuck" keeps its amber pill. It is a delivery problem, close to a failure, and `stateLabel` is shared with the device page's history. The cost: one amber pill outside the notice tint.

### Task 7: Device page head

**Files:**
- Modify: `src/components/devices/DeviceHero.tsx`
- Test: `DeviceHero.test.tsx` (new)

Steps:
- [ ] **Pin** Current for three devices: an iPhone, a Mac without the agent, and a device in Lost Mode.
- [ ] **RED, IDP:**
  - **Card:** `idp:rounded-xl idp:shadow-none`.
  - **Title:** `idp:text-xl idp:font-bold`. This is the IDP 20/700 page title.
  - **Freshness pill:** `data-slot="pill"` plus `IDP_PILL`, so its dot hides and the corners become 6px.
  - **Vital label:** `idp:text-[13px] idp:font-normal idp:text-text-tertiary`.
  - **Vitals strip:** `idp:bg-transparent`, so it is not grey under a white card.
- [ ] **GREEN**, then commit.
- [ ] **Ledger rulings:**
  - Counts on the device-page tabs (failed apps, open incidents) stay under IDP. They flag problems rather than show totals.
  - Vital tones stay: red for FileVault off and for a long silence, amber for an available update.

### Task 8: Browser proof and gate

- [ ] **Current identity.** Run the computed-style compare against the Task 0 base for these routes, on both tenants:
  - `/devices` and `/devices?os=macos`;
  - `/devices/groups`;
  - `/devices/patches`;
  - `/devices/activity`;
  - one device page.
- [ ] **IDP checks, sample tenant:**
  - tiles filter, and clicking a chosen tile again clears it;
  - tick 3 devices, then Lock: the notice shows and the selection clears;
  - Esc in a row menu keeps the selection;
  - the pager pages 25 rows at a time;
  - placeholders fit their fields;
  - the Patches menu shows the right disabled items;
  - Activity's "Need follow-up" number is not red;
  - the device head: 20px title, pill without a dot.
- [ ] **New tenant:** Groups and Patches show compact empty states, with at most one solid button per view.
- [ ] Restore localStorage. Run the full gate, then `git checkout -- src`.
- [ ] Final review on Opus with this plan's Review Focus.
