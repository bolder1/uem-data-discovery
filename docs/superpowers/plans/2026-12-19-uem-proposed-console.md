# UEM Proposed console Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Proposed console to UEM, behind a Today / Proposed switch. It holds a grouped rail, Ctrl+K search, Appearance, a customizable Home dashboard, the Self-service portal admin, Templates, Settings and an Automation concept page.

**Architecture:** One `createBrowserRouter` with two branches. Today keeps `AppShell` at `/`. Proposed uses `ProposedShell` at `/p`, mounts the same page components under `/p/...`, and adds new pages under `src/proposed/`. Logic (layout engine, appearance, templates, settings draft, portal store) is plain TypeScript with vitest tests. Screens use UEM's Tailwind/shadcn kit only.

**Tech Stack:** React 19, Vite 8, Tailwind 4, shadcn/`radix-ui`, react-router-dom 7, vitest 5 (node environment), lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-19-uem-proposed-console-design.md` (read it first; this plan argues from it).

## Global Constraints

- Today's look and behaviour must not change. Edits to Today files are allowed only when they are behaviour-neutral in Today (link helper, optional props).
- Follow `DESIGN.md` / `CLAUDE.md`: blue-600 brand, slate neutrals, gray when idle and brand when selected, semantic colour only for status/risk and always with a label. Tables are left-aligned, and only the action column is `text-center`. No `text-right`. `tabular-nums` on figures.
- No IdP CSS, no orange accent, no `motion` in new Proposed code. Use CSS transitions and pointer events. Ported portal files may keep their existing `motion/react` use.
- Multi-step work goes on pages or in side sheets, never in modals. Dialogs are only for confirms.
- localStorage keys: `uem.console`, `uem.proposedRail.folds`, `uem.appearance`, `uem.dashboards`, `uem.templates`, `uem.settings`, `uem.portal`. Every read is guarded and falls back to defaults.
- Copy is sentence case and plain admin language. Anything not built says "Coming soon".
- Gate after every task: `npx tsc -b` (0 errors), `npx oxlint` (no new errors), `npx vitest run` (all pass), `npm run build`. Then check the task's screens in the browser.
- The worktree has no `node_modules`; packages resolve from the main checkout (`C:/Projects/uem-data-discovery-main/node_modules`). If Task 7 needs `simple-icons`, run `npm install simple-icons@^16.41.0` in the worktree.

## Review Focus

1. **Corrupt or old localStorage** (bad JSON, an older version, unknown widget types). Each store loads its defaults and drops unknown entries. Tests are in Tasks 3, 4, 8 and 9.
2. **Switching back to Today after a Proposed dark/compact session.** `<html>` must carry no appearance class or `data-*` attribute. Test in Task 3 (`clearAppearance`); browser check in Task 3.
3. **A deep link into Proposed, e.g. `/p/devices/xyz`, then a click on a row link.** The admin must stay under `/p`. Test in Task 1 (`consoleHref`); browser check in Task 1.
4. **Removing the last widget from a column, or the last column from a row.** The empty column or row is removed rather than left as a hole. Test in Task 4.
5. **Leaving Settings with unsaved changes, by rail click or Today switch.** The leave guard asks first. Browser check in Task 9; the draft diff test is in Task 9.

---

### Task 1: Switch, Proposed shell, rail, console-aware links

**Files:**
- Create: `src/lib/consoleVersion.ts`, `src/lib/consoleVersion.test.ts`, `src/proposed/shell/ProposedShell.tsx`, `src/proposed/shell/ProposedRail.tsx`, `src/proposed/shell/ProposedTopbar.tsx`, `src/proposed/shell/proposedNav.ts`, `src/proposed/shell/proposedNav.test.ts`, `src/proposed/shell/ConsoleSwitch.tsx`, `src/proposed/ComingSoon.tsx`
- Modify: `src/App.tsx` (adds the `/p` branch), `src/components/layout/Topbar.tsx` (adds `ConsoleSwitch`), and every file with a hard-coded absolute `to=`/`navigate(` (about 54 hits; find them with `grep -rnE "to=\{?[\"'\`]/|navigate\([\"'\`]/" src`)

**Interfaces:**
- Produces:
  - `type ConsoleVersion = 'today' | 'proposed'`, `useConsoleVersion(): ConsoleVersion` (derived from the URL: a path that starts with `/p` is proposed), `setStoredConsole(v)`, `readStoredConsole(): ConsoleVersion` (key `uem.console`, used only to pick where `/` lands).
  - `consoleHref(version: ConsoleVersion, path: string): string` and the hook `useConsoleHref(): (path: string) => string`.
  - `NAV: NavSection[]`, where `NavSection {id, label?, rows: NavRow[], foldable}` and `NavRow {id, label, icon: LucideIcon, to: string, soon?: boolean}`.
  - `findRow(pathname): NavRow | undefined`.
  - `<ComingSoon title body />`.

- [ ] **Step 1: Write failing tests** in `consoleVersion.test.ts`:
  - `consoleHref('today','/devices') === '/devices'`
  - `consoleHref('proposed','/devices') === '/p/devices'`
  - `consoleHref('proposed','/p/devices') === '/p/devices'` (no double prefix)
  - `consoleHref('proposed','https://x') === 'https://x'`
  - `versionOfPath('/p') === 'proposed'`, `versionOfPath('/policies') === 'today'`, `versionOfPath('/pdf') === 'today'`

  In `proposedNav.test.ts`:
  - every row `to` starts with `/p`
  - row ids are unique
  - `findRow('/p/devices/abc')?.id === 'devices'` (longest-prefix match)
  - `findRow('/p')?.id === 'home'`
- [ ] **Step 2: Run** `npx vitest run src/lib/consoleVersion.test.ts src/proposed/shell/proposedNav.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** `consoleVersion.ts` (pure functions plus a `useLocation`-based hook) and `proposedNav.ts` with the spec §2 table:
  - Home `/p`
  - Devices: `/p/devices`, `/p/devices/activity`
  - Policies: `/p/mdm/windows/policies`, `/p/mdm/apple/profiles`, `/p/templates`
  - Apps: `/p/application-management`, `/p/mdm/apple/app-library`, `/p/mdm/categories`
  - Data protection: `/p/data-discovery`, `/p/data-discovery/sources`, `/p/data-discovery/policies`, `/p/data-discovery/results`, `/p/content-filtering`
  - Self-service portal: `/p/portal`, `/p/portal/approvals`, `/p/portal/devices`, `/p/portal/sections`, `/p/portal/branding`, `/p/portal/catalog`, `/p/portal/form`, `/p/portal/bookmarks`
  - Automation `/p/automation`
  - Foot: `/p/settings`, `/p/appearance`

  Reused Today pages keep their own sub-paths under `/p`, so `consoleHref` is a plain prefix.
- [ ] **Step 4: Run tests.** Expected: PASS.
- [ ] **Step 5: Build the shell.** In `App.tsx`, add a sibling route `{ path: 'p', element: <ProposedShell/>, children: [...] }`. It mounts the same page elements at the same relative paths as Today, plus placeholder `<ComingSoon/>` elements for home, templates, portal/*, automation, settings and appearance (later tasks replace these).
  - `ProposedShell` copies `AppShell`'s frame, including the `wide` handle. It uses `ProposedRail` (grouped and foldable, fold state in `uem.proposedRail.folds`, the active row shown as `bg-brand/5 text-brand`) and `ProposedTopbar` (switch, search trigger placeholder, bell, avatar menu linking Appearance and Settings).
  - `ConsoleSwitch` is a two-segment control. "Today" goes to `/`, "Proposed" to `/p`, and both write `uem.console`.
  - The index route at `/` sends the admin to `/p` when `readStoredConsole()==='proposed'`, and otherwise to `/data-discovery` as today.
- [ ] **Step 6: Route every hard-coded absolute link** through `useConsoleHref()`, e.g. `to={href('/devices/' + id)}` and `navigate(href('/mdm/windows/policies'))`. Rerun the grep; only links built with `href(` may remain.
- [ ] **Step 7: Gate and browser check.**
  - Today: every rail item and the device row click behave exactly as before.
  - Proposed: open `/p/devices`, click a device, then its back link; the URL stays under `/p` and the Proposed rail stays.
  - The switch round-trips.
- [ ] **Step 8: Commit** with `git commit -m "Proposed console: switch, shell, rail, console-aware links"`.

### Task 2: Ctrl+K search

**Files:**
- Create: `src/proposed/search/searchIndex.ts`, `src/proposed/search/searchIndex.test.ts`, `src/proposed/search/SearchDialog.tsx`
- Modify: `src/proposed/shell/ProposedTopbar.tsx`

**Interfaces:**
- Consumes: `NAV` (Task 1). Settings entries are added by Task 9 through `registerSearchSource(source: () => SearchItem[])`.
- Produces: `SearchItem {id, kind: 'page'|'setting'|'device'|'policy', label, hint?, to}`, `buildIndex(): SearchItem[]`, `search(items, query, limit=20): SearchItem[]`, `registerSearchSource`.

- [ ] **Step 1: Failing tests:**
  - `search(items,'dev')` lists the Devices page first. Ranking order: label startsWith, then word-start, then contains.
  - A device is found by serial.
  - Blank query returns `[]`.
  - Matching is case-insensitive.
  - Every `to` starts with `/p`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Sources:
  - NAV rows
  - `inventory` (name and serial → `/p/devices/:id`)
  - Windows policies (`/p/mdm/windows/policies/:id`) and Apple profiles (`/p/mdm/apple/profiles/:id`) from their seed data
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Build `SearchDialog`** (shadcn `Dialog`, grouped results, arrow keys plus Enter). Ctrl+K / Cmd+K opens it from anywhere in Proposed, and the topbar search box opens it too.
- [ ] **Step 6: Gate, browser check** (Ctrl+K, type a serial, Enter lands on the device), **commit** with `git commit -m "Proposed console: Ctrl+K search"`.

### Task 3: Appearance

**Files:**
- Create: `src/proposed/appearance/appearance.ts`, `appearance.test.ts`, `src/proposed/appearance/AppearancePage.tsx`, `src/proposed/appearance/appearance.css`
- Modify: `src/proposed/shell/ProposedShell.tsx` (apply on mount, clear on unmount), `src/App.tsx` (`/p/appearance`), `src/main.tsx` or `src/index.css` (import `appearance.css`)

**Interfaces:**
- Produces:
  - `Appearance {mode: 'light'|'dark'|'system', accent: AccentId, sidebar: 'light'|'tinted', density: 'comfortable'|'compact', textSize: 13|14|15|16, corners: 'rounded'|'square', reduceMotion, highContrast, underlineLinks, safeStatus, striped: boolean, pageSize: 10|25|50, timeZone: string, dateFormat: 'd MMM yyyy'|'yyyy-MM-dd'|'MM/dd/yyyy', startPage: string}`
  - `AccentId = 'blue'|'indigo'|'teal'|'violet'|'slate'|'green'` (no orange, red or amber: those are reserved for status)
  - `DEFAULT_APPEARANCE`, `loadAppearance(raw: string|null): Appearance`, `saveAppearance(a)`, `useAppearance(): [Appearance, (patch: Partial<Appearance>) => void, reset: () => void]`
  - `appearanceAttrs(a, systemDark: boolean): {className: string[], data: Record<string,string>, vars: Record<string,string>}`
  - `applyAppearance(root: HTMLElement, a)` and `clearAppearance(root)`
  - `formatDate(d: Date, a)` for later tasks

- [ ] **Step 1: Failing tests:**
  - `loadAppearance(null)` deep-equals `DEFAULT_APPEARANCE`
  - `loadAppearance('{bad')` returns defaults
  - `loadAppearance('{"accent":"orange","textSize":99}')` returns default accent and textSize, other fields kept
  - `appearanceAttrs({...D, mode:'dark'}, false).className` contains `'dark'`
  - `mode:'system'` with `systemDark=true` gives `'dark'`
  - accent `'teal'` sets `vars['--brand']` and `vars['--primary']` to the same HSL string, and sets neither `--success` nor `--danger`
  - `density:'compact'` gives `data['data-density']==='compact'`
  - `clearAppearance` on an element that had `applyAppearance` leaves no `dark` class, no `data-density` and no inline `--brand` (use a minimal fake element with `classList`, `dataset` and `style.setProperty`/`removeProperty`)
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `appearance.css` holds:
  - a `.dark` token block (slate-950 canvas, slate-900 cards, slate-800 borders, readable status hues)
  - `[data-density=compact]` (tighter table rows and card padding via CSS vars used in `ui/table.tsx` only if already var-driven; otherwise target `table td, table th` padding inside `[data-density=compact]`)
  - `--app-font-size` on `html` from `textSize`
  - `[data-corners=square]` (radius 0.25rem)
  - `[data-underline=true] a`
  - `[data-reduce-motion=true] *` (transition-duration 0)
  - `[data-stripes=true] tbody tr:nth-child(even)`
  - `[data-safe-status=true]` (status hues swapped to blue/orange-safe pairs, still labelled)
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Wire the shell and build the page.**
  - `ProposedShell`: `useLayoutEffect` applies to `document.documentElement` and clears on unmount; it follows `matchMedia('(prefers-color-scheme: dark)')` for system.
  - `AppearancePage`: tabs Theme, Display, Accessibility, Tables and Region (shadcn `Tabs`), radio cards and selects, a "Reset to defaults" link, and a live preview strip (button, table row, status badge, card).
  - Changes apply immediately and save; there is no save button.
- [ ] **Step 6: Gate and browser check.**
  - Dark plus compact plus teal in Proposed; open a Sheet and a dropdown (both themed).
  - Switch to Today: light, default, no attributes on `<html>`.
  - Restore the defaults afterwards.
- [ ] **Step 7: Commit** with `git commit -m "Proposed console: appearance"`.

### Task 4: Dashboard engine

**Files:**
- Create: `src/proposed/dashboard/model.ts`, `layout.ts`, `layout.test.ts`, `catalog.ts`, `layouts.ts`, `themes.ts`, `storage.ts`, `storage.test.ts`

**Interfaces:**
- Produces:
  - `WidgetType` (string union of the catalogue ids in Task 5)
  - `WidgetSize = 's'|'m'|'l'`
  - `WidgetInstance {id, type: WidgetType}`
  - `Column {id, span: number /*1–12*/, widgets: WidgetInstance[] /*≤3*/}`
  - `Row {id, columns: Column[]}`
  - `Dashboard {id, name, rows: Row[], theme: ThemeId, range: '24h'|'7d'|'30d'}`
  - `WidgetDef {type, title, category: 'Fleet'|'Compliance'|'Policies'|'Apps'|'Data protection'|'Admin', minSpan, maxSpan, defaultSpan, description}`
  - `CATALOG: WidgetDef[]`
  - `layout.ts` (all pure, all return a new `Dashboard`): `addWidget(d, type, rowId?)` (into the first row with room, where row spans total ≤12; else a new row), `removeWidget(d, widgetId)` (drops empty columns and rows), `moveWidget(d, widgetId, dir: 'left'|'right'|'up'|'down')`, `dropWidget(d, widgetId, target: {rowId, index})`, `resizeColumn(d, columnId, span)` (clamped to the column's widgets' min/max and to the row's room), `tidy(d)`
  - `LAYOUTS: {id, name, description, build(): Dashboard['rows']}[]`: Fleet overview, Compliance, Security operations, Blank
  - `ThemeId = 'default'|'slate'|'contrast'|'soft'` and `THEMES: Record<ThemeId, {label, vars: Record<string,string>}>`
  - `loadDashboards(raw): Dashboard[]` (version key `v:1`; unknown widget types dropped; empty → `[seedFleetOverview()]`), `saveDashboards(ds)`
  - `useDashboards()` hook returning `{dashboards, activeId, setActive, update(id, fn), create(name, layoutId), rename, duplicate, remove}` with undo/redo stacks of size 30 for the active dashboard in Customize mode: `beginEdit()`, `commit()`, `cancel()`, `undo()`, `redo()`, `canUndo`, `canRedo`

- [ ] **Step 1: Failing tests** (`layout.test.ts`):
  - adding to a full row (spans total 12) creates a new row
  - removing the only widget of a column removes the column; removing the last column removes the row
  - `moveWidget` 'right' swaps with the next column's first slot; at the row end it is a no-op
  - `resizeColumn` clamps to `[minSpan,maxSpan]` and never lets row spans exceed 12
  - `dropWidget` into a column that already holds 3 widgets returns the dashboard unchanged
  - every `LAYOUTS[i].build()` has row spans ≤ 12 and only catalogue types

  `storage.test.ts`:
  - bad JSON gives the seed
  - an unknown widget type is dropped
  - a wrong `v` gives the seed
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Port the ideas from IdP `src/brand/dashboard/{model,layout}.ts` as reference only; don't import them.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** with `git commit -m "Proposed dashboard: layout engine and storage"`.

### Task 5: Fleet metrics and widgets

**Files:**
- Create: `src/data/fleetMetrics.ts`, `src/data/fleetMetrics.test.ts`, `src/proposed/dashboard/widgets/*.tsx` (one file per category), `src/proposed/dashboard/widgets/index.ts`, `src/proposed/dashboard/WidgetFrame.tsx`, `src/proposed/dashboard/charts.tsx` (tiny SVG bar/donut/sparkline, no chart library)

**Interfaces:**
- Consumes: `inventory`, `deviceHealth`, `daysSinceCheckIn` (`src/data/deviceInventory.ts`); Windows policies and Apple profiles seed data; Data Discovery `findings`/`scans`; portal requests (Task 7) through an optional `pendingApprovals?: number` prop (shows "—" until Task 7 wires it).
- Produces:
  - `fleetMetrics(range, staleDays = 30)` returning `{byOs, enrollment, checkInFreshness, ownership, enrollTrend, complianceRate, nonCompliant, encryption, osCurrency, pendingUpdates}`
  - `WIDGETS: Record<WidgetType, {render(props: {range, staleDays}): ReactNode, csv(): string[][]}>`

- [ ] **Step 1: Failing tests:**
  - `fleetMetrics('7d').byOs` sums to `inventory.length`
  - `nonCompliant.length` equals the count of `deviceHealth(d)==='Not compliant'`
  - `complianceRate` is in [0,100]
  - raising `staleDays` never increases the stale count
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the metrics, then the widgets for the spec §3 catalogue (21 types; ids kebab-case, e.g. `devices-by-os`).
  - `WidgetFrame` has the title, a menu (Expand, Download CSV, and in Customize mode Move ←→↑↓, Resize, Remove), and a skeleton while mounting.
  - Status colours only via existing `HEALTH_META`; everything else uses gray plus brand.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** with `git commit -m "Proposed dashboard: fleet metrics and widgets"`.

### Task 6: Home page (dashboard UI)

**Files:**
- Create: `src/proposed/dashboard/HomePage.tsx`, `DashboardTabs.tsx`, `Board.tsx` (rows and columns grid, pointer drag with a drop indicator), `WidgetStore.tsx` (side `Sheet`: category list, search, preview, Add), `NewDashboardSheet.tsx` (pick a layout or blank, name), `ExpandSheet.tsx`
- Modify: `src/App.tsx` (`/p` index uses `HomePage`)

**Interfaces:**
- Consumes: Tasks 4 and 5.

- [ ] **Step 1: Build the page.**
  - Header: dashboard tabs (rename, duplicate, delete with an `AlertDialog` confirm; the last one can't be deleted), range picker, theme menu, and Customize.
  - Customize mode: bar with Add widget, Undo, Redo, Cancel and Done (primary).
  - Drag: pointer events on the widget header with `setPointerCapture`, `elementsFromPoint` to find the target column and index, and a drop line drawn in brand.
  - Resize: a column-edge handle that snaps to twelfths, plus the menu's Resize options.
  - Theme vars apply on the board's container only.
- [ ] **Step 2: Gate and browser check.**
  - Add a widget from the store.
  - Drag it to another row.
  - Resize it, then Undo and Redo.
  - Cancel restores the board; Done persists across a reload.
  - New dashboard from "Compliance"; delete it.
  - Download CSV gives a file.
- [ ] **Step 3: Commit** with `git commit -m "Proposed console: Home dashboard"`.

### Task 7: Self-service portal admin

**Files:**
- Create: `src/proposed/portal/` with:
  - `types.ts`, `sampleData.ts`, `store.tsx`, `diff.ts`, `csv.ts`, `validate.ts` (from the portal's `src/lib/*`)
  - `pages/{Overview,Requests,RequestDetail,Devices,Sections,Branding,Catalog,RequestForm,Bookmarks}.tsx` (from `src/pages/admin/*`)
  - `components/{PublishBar,ApprovalCard,BulkImportDialog,AppLogo,Illustrations,common}.tsx`
  - `preview/*` (from `src/components/portal/*`)
  - `store.test.ts`
- Modify: `src/App.tsx` (`/p/portal/*`, `PortalProvider` wrapping the `/p` branch element)

Source repo: `C:/Projects/self-service-portal` (read only).

**Interfaces:**
- Produces:
  - `PortalProvider`, `usePortal()` (the portal store API as is: `updateDraft`, `discardDraft`, `publish`, `syncDevice`, `submitRequest`, `decideRequest`, `withdrawRequest`, `resetDemo`), stored in `uem.portal`
  - `pendingApprovalCount(state): number`, consumed by Task 6's widget
  - `portalDevices(state): PortalDevice[]`: UEM `inventory` filtered to Apple platforms, joined with the portal's sync record per device id (version and last sync are seeded deterministically from the id)

- [ ] **Step 1: Failing tests:**
  - `loadPortal('{bad')` gives the seed
  - `publish` bumps the version number and empties the diff
  - `decideRequest(id,'approved',{addToCatalog:true})` adds the app to the draft catalog
  - `portalDevices(seed).length` equals the number of Apple devices in `inventory`
  - `pendingApprovalCount(seed)` equals the seed's pending count
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Port.**
  - Copy the files and fix imports to `@/components/ui/*`; where the portal's primitive differs, use UEM's.
  - Drop `AdminShell`, `TopBar`, `auth.tsx` and the role guards.
  - Page headers use UEM's `PageHeader`; `PublishBar` sits in `PageFooterSlot`.
  - Replace the portal's device seed with `portalDevices`.
  - Requester names map to `inventory` users where the names match.
  - Install `simple-icons` if it's imported.
  - Keep the "Proposed" pill (`ProposedTag`) out; the whole console is Proposed.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Wire** the Home "Pending app approvals" widget to `pendingApprovalCount`.
- [ ] **Step 6: Gate and browser check.**
  - Approve a request with Add to catalog; the Home widget count drops.
  - Edit branding and watch the preview update.
  - Publish with a note and see version +1.
  - Import the sample CSV into the catalog.
  - Tables are left-aligned with a centred action column.
- [ ] **Step 7: Commit** with `git commit -m "Proposed console: Self-service portal admin"`.

### Task 8: Templates

**Files:**
- Create: `src/data/policyTemplates.ts`, `src/data/policyTemplates.test.ts`, `src/proposed/templates/{TemplatesPage,TemplateCard,TemplatePreviewSheet,SaveAsTemplateSheet,StartFromStep}.tsx`, `src/proposed/templates/useTemplates.ts`
- Modify:
  - `src/pages/profiles/ConfigProfileEditorV2.tsx`: import `APPLE_TEMPLATES` from the data file instead of a local `TEMPLATES` (Today keeps the same 4 in the same order); add optional `initialPayloadKeys?: string[]` and `onSaveAsTemplate?` props.
  - `src/pages/windowsPolicy/WindowsPolicyWizard.tsx`: optional `initialDraft?: Partial<PolicyDraft>`; read `?template=<id>` only when `useConsoleVersion()==='proposed'`.
  - `src/pages/windowsPolicy/WindowsPolicyDetail.tsx`: a "Save as template" menu item only in Proposed.

**Interfaces:**
- Produces:
  - `PolicyTemplate {id, name, platform: 'windows'|'apple', category: string, summary, source: 'miniorange'|'yours', windows?: WindowsPolicy['categories'], apple?: string[]}`
  - `MINIORANGE_TEMPLATES: PolicyTemplate[]` (6 Windows per spec §4, plus the 4 Apple), `APPLE_TEMPLATES` (the existing 4, same keys)
  - `templateSummary(t): {category: string, count: number}[]`
  - `useTemplates()`, which returns `{yours, store, add(id), remove(id), saveFrom(name, summary, settings)}` stored in `uem.templates`
  - `templateToDraft(t): Partial<PolicyDraft>`

- [ ] **Step 1: Failing tests:**
  - every Windows template's settings validate with `validateCategory` (no errors)
  - template ids are unique
  - `APPLE_TEMPLATES` keys equal the old list: `blank`, then the existing three in order (copy the keys from `ConfigProfileEditorV2.tsx` before the edit)
  - `templateToDraft` copies categories without sharing object references
  - `loadTemplates('{bad')` gives `[]`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the data and the page:
  - tabs Your templates / miniOrange templates, platform and category filters, search
  - cards with Preview, Use and Add to yours (with an Undo toast), Delete with a confirm
  - Use goes to `/p/mdm/windows/policies/new?template=id` or the Apple equivalent; the wizard opens prefilled with a "Started from <name>" line
  - Save as template opens a side sheet
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate and browser check.** Use "BitLocker enforcement", then the wizard shows BitLocker filled in. Save an existing policy as a template; it appears in Your templates. Today's Apple editor still shows its 4 templates.
- [ ] **Step 6: Commit** with `git commit -m "Proposed console: templates"`.

### Task 9: Settings

**Files:**
- Create: `src/proposed/settings/{sections.ts, settingsStore.ts, settingsStore.test.ts, SettingsPage.tsx, ReviewSheet.tsx, LeaveGuard.tsx}`
- Modify: `src/App.tsx` (`/p/settings/:section?`), `src/proposed/search/searchIndex.ts` (registers settings), Task 5's metrics caller (`staleDays` from settings), Task 7's portal (hide the portal rail rows when `enablePortal` is false; `approvalRequired` false auto-approves new requests)

**Interfaces:**
- Produces:
  - `SettingField {key, section: SectionId, label, kind: 'text'|'number'|'toggle'|'select'|'multiselect'|'readonly', options?, min?, max?, help?}`
  - `SectionId = 'general'|'enrollment'|'device-defaults'|'compliance'|'notifications'|'portal'|'admins'|'integrations'`
  - `SECTIONS`, `FIELDS`, `DEFAULT_SETTINGS: Record<string, SettingValue>`
  - `useSettings(): {saved, draft, set(key, v), discard(), save(): AuditEntry, changes: Change[]}` (one draft across all sections; stored in `uem.settings`)
  - `diffSettings(saved, draft): Change[]`, where `Change {key, label, section, before: string, after: string}`
  - `useSetting(key)` for the three wired keys `staleDays`, `enablePortal` and `approvalRequired`

- [ ] **Step 1: Failing tests:**
  - `diffSettings(D, D)` is `[]`
  - changing `staleDays` from 30 to 14 gives one change with `before:'30 days'`, `after:'14 days'`
  - `loadSettings('{bad')` gives the defaults
  - an unknown key in storage is dropped
  - numbers are clamped to min/max on load
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the page:
  - left section list (links to `/p/settings/:section`); fields per spec §5
  - a sticky footer bar when `changes.length>0`: "N changes · Discard · Review & save"
  - `ReviewSheet` lists before → after grouped by section; Save shows `AuditStamp`
  - `LeaveGuard` uses react-router `useBlocker` when changes exist, with an AlertDialog offering Keep editing / Discard and leave
  - Admins & roles is a read-only table; Integrations shows status rows with Coming soon actions
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate and browser check.**
  - Set stale to 14 days, Review & save; Home's freshness widget changes.
  - Turn off Enable portal; the portal rows leave the rail.
  - Edit, then click Home; the guard asks first.
  - Ctrl+K "retention" lands on General.
- [ ] **Step 6: Commit** with `git commit -m "Proposed console: settings"`.

### Task 10: Automation concept page and final pass

**Files:**
- Create: `src/proposed/automation/AutomationPage.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Build `/p/automation`.**
  - A "Coming soon" header.
  - A static diagram drawn with divs and Tailwind: Trigger → Scope → Conditions → Actions, with an Otherwise branch.
  - The mapping table from spec §8 (left-aligned).
  - Four example workflow cards: Non-compliant device, lock after 24 h; New Mac enrolled, apply baseline; App request, approval, install; Not seen 30 days, notify then retire.
  - No buttons that pretend to work.
- [ ] **Step 2: Run the full gate.** Then do a browser sweep of every rail row in Proposed (light, then dark plus compact) and every Today rail row.
- [ ] **Step 3: Commit** with `git commit -m "Proposed console: automation concept page"`.
