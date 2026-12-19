# UEM Proposed console: design

Date: 19 Dec 2026 · Owner: Surajit Dutta · Status: draft for approval

## Intent

Bring the parts of the IdP Policy Engine prototype that are common to any miniOrange admin
console into UEM, and fold the Self-service portal's admin side in as a UEM section. The
current UEM stays untouched; the new work is a **Proposed** console behind a Today / Proposed
switch, so the owner can show both and compare.

Why: the IdP prototype proved these patterns (customizable dashboard, templates, a settings
page with one save path, appearance preferences). UEM has none of them today. The
Self-service portal was built as a separate app but its admin side belongs to the UEM admin.

## Goals

1. A **Today / Proposed** switch. Today renders the current UEM exactly as it is. Proposed
   renders a new shell with its own rail.
2. **Home: a customizable dashboard** with device-focused widgets, several named dashboards,
   Customize mode (add, remove, resize, reorder), layouts to start from, and themes.
3. **Templates** for Windows policies and Apple profiles: a template store, preview, Use
   (prefills a new draft), and Save as template from an existing policy/profile.
4. **Settings**: one page, sections on the left, one draft, one save bar, Review & save
   (before → after list), leave guard.
5. **Appearance**: a preferences page (theme, accent, density, text size, motion, tables,
   region) applied to the whole Proposed console and saved in the browser.
6. **Self-service portal (admin)** as a Proposed section: Overview, Approvals, Devices,
   Sections, Branding, Catalog, Request form, Bookmarks, with draft → publish → numbered
   versions and the live device preview.
7. **Workflow concept**: a written design only (section "Workflow concept" below) and an
   Automation rail entry that shows it as "Coming soon". Not built in this round.

## Non-goals

- No changes to Today screens, routes or behaviour.
- No backend. Seed data, in-memory stores, localStorage only for preferences and the
  portal's demo state.
- Not moving the end-user portal (the device simulator for teachers/students). It stays the
  separate app at self-service-portal-two.vercel.app.
- No shared package or monorepo with IdP. IdP code is read as a reference, not imported.
- No change to the IdP repo.

## Anti-goals (failure even if it works)

- Two visual languages inside UEM: no IdP orange, no IdP CSS files, no `kit.css`.
- Proposed breaking Today (a shared provider, route or token change that alters Today).
- Fake controls: every button in Proposed either works on seed data or is visibly marked
  Coming soon.

## Constraints

- UEM stack: React 19, Vite 8, Tailwind 4, shadcn/radix (`radix-ui` unified package),
  react-router-dom 7 data router (`createBrowserRouter` in `src/App.tsx`).
- Follow `DESIGN.md` and `CLAUDE.md`: blue-600 brand, slate neutrals, gray when idle / brand
  when selected, semantic colour only for status/risk with a label, tables left-aligned with
  only the action column centred, steppers for multi-step work, no modals for multi-step
  work, Inter, `tabular-nums`.
- DESIGN.md v1 says no animation library. Dashboard drag and resize use pointer events and
  CSS transitions only (`motion` stays unused in Proposed).
- Verification: `npx tsc -b`, `npx oxlint`, `npx vitest run`, `npm run build`, then a browser
  check of every new screen. Logic modules (layout engine, appearance, templates, settings
  draft, portal store) get vitest tests (node environment, no jsdom).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **Chosen** | **Rebuild the ideas in UEM's kit.** Port the IdP logic (dashboard layout engine, appearance model, template and settings flows) as plain TypeScript; draw every screen with UEM's Tailwind/shadcn components. Bring the portal admin pages over nearly as-is, since they already use the same kit and tokens. | More work on the dashboard (IdP's 4,900-line stylesheet is redone in Tailwind); one coherent look that follows DESIGN.md. |
| Rejected | Copy IdP code with its CSS. | Fastest pixel match, but two design systems in one app, IdP's orange brand, and the sign-in data layer has to be torn out regardless. |
| Rejected | Shared package for both apps. | Cleanest long term; needs a monorepo and rework of IdP. Too heavy for a prototype. |

Owner chose: Today / Proposed switch (19 Dec), Rebuild in UEM's kit (19 Dec).

## The design

### 1. The switch

- `src/lib/consoleVersion.ts`: `'today' | 'proposed'`, stored in localStorage `uem.console`,
  read through `useSyncExternalStore` (same pattern as `designVariant.ts`). Unreadable
  storage falls back to Today.
- The switch lives in the Topbar of both shells as a small segmented control
  "Today · Proposed". Switching navigates to that console's home (`/` for Today's default,
  `/p` for Proposed).
- Routing: Proposed is a second branch of the same router under `/p/*`, with its own
  `ProposedShell` layout route. Today's routes are unchanged. Proposed pages may reuse Today
  page components (Devices, Windows policies, Apple profiles, Data Discovery) mounted under
  `/p/...` so the rail works end to end without duplicating them.

### 2. Proposed shell and rail

`src/proposed/shell/ProposedShell.tsx`, `ProposedRail.tsx`, `proposedNav.ts` (pure data).
Grouped, foldable sections; fold state saved in `uem.proposedRail.folds`.

| Section | Rows → route |
|---|---|
| (top) | Home → `/p` |
| Devices | All devices → `/p/devices`, Activity → `/p/devices/activity` |
| Policies | Windows policies → `/p/policies/windows`, Apple profiles → `/p/policies/apple`, Templates → `/p/templates` |
| Apps | Application management, App library, Categories (existing pages) |
| Data protection | Data Discovery dashboard, Sources, Policies, Results; Content filtering |
| Self-service portal | Overview, Approvals, Devices, Sections, Branding, Catalog, Request form, Bookmarks → `/p/portal/*` |
| Automation | Workflows → `/p/automation` (Coming soon page with the concept) |
| (foot) | Settings → `/p/settings`, Appearance → `/p/appearance` |

Topbar in Proposed: the switch, global search box (finds rail rows and settings by name;
Ctrl+K), notifications bell, avatar menu with Appearance and Settings.

### 3. Home: customizable dashboard

Engine (`src/proposed/dashboard/`), ported from IdP `src/brand/dashboard/` as logic only:

- `model.ts`: `Dashboard {id, name, rows, theme, from?}`; `Row {columns}`;
  `Column {span (twelfths), widgets: WidgetInstance[] (≤3 stacked)}`;
  `WidgetInstance {id, type, size}`. Stored in localStorage `uem.dashboards` (versioned).
- `layout.ts`: add, remove, move, resize with min/max spans per widget type; tidy.
- `catalog.ts`: widget types with category, title, default and min/max size.
- `layouts.ts`: starting layouts ("Fleet overview", "Compliance", "Security operations",
  "Blank").
- `themes.ts`: a handful of themes expressed as token overrides on the dashboard surface
  only (Default, Slate, Contrast, Soft blue). No orange.

What the admin sees and does:

- Tabs of named dashboards (Fleet overview seeded); New dashboard (from a layout or blank),
  rename, duplicate, delete (confirm).
- A time range picker for the whole dashboard (24 h, 7 d, 30 d).
- **Customize** mode: Add widget opens a widget store (side sheet, categories, search,
  preview); drag widgets between columns; resize by column span; remove; Undo / Redo;
  Done saves, Cancel discards.
- Per widget: Expand (full-width sheet), Download CSV.

Widget catalogue (first set, all from UEM seed data; category in brackets):

- [Fleet] Devices by OS, Enrollment status, Last check-in freshness, Device ownership
  (corporate/BYOD), New enrollments trend
- [Compliance] Compliance rate, Non-compliant devices (list), Encryption status
  (BitLocker/FileVault), OS version currency, Pending OS updates
- [Policies] Policy assignment coverage, Policies failing to apply, Recently changed
  policies, Profiles by platform
- [Apps] App install failures, Most requested apps, Pending app approvals (from the portal)
- [Data protection] Sensitive findings by risk, Exposed items, Scan activity (reuse Data
  Discovery data)
- [Admin] Recent admin activity (audit), Getting started checklist

Where seed data is thin, add a small `src/data/fleetMetrics.ts` derived from
`deviceInventory.ts` so numbers agree across widgets and the Devices page.

### 4. Templates

`src/data/policyTemplates.ts` (lifts the 4 Apple `TEMPLATES` out of
`ConfigProfileEditorV2.tsx` and adds Windows ones) and `src/proposed/templates/`.

- Template = `{id, name, platform: 'windows' | 'apple', summary, category, source:
  'miniorange' | 'yours', settings}` where `settings` is a Windows `categories` partial or an
  Apple payload key list.
- **Templates page** (`/p/templates`): two tabs, *Your templates* and *miniOrange templates*
  (the store). Cards with name, platform, what it sets (counts by category). Filter by
  platform and category; search.
- Card actions: Preview (side sheet listing each setting and value, read-only), Use (opens
  the existing create wizard with the draft prefilled), Add to your templates (from the
  store, with Undo toast), Delete (yours only, confirm).
- **Save as template** in the Windows policy detail and Apple profile editor (Proposed only):
  name + description, copies the current settings.
- The existing wizards gain an optional first step "Start from" (Blank or a template) only
  when reached from Proposed; Today's wizard is unchanged.
- Seed miniOrange templates: Windows: Corporate baseline, Kiosk, BitLocker enforcement,
  Defender baseline, Windows Update rings, Password policy. Apple: the existing four.

### 5. Settings

`src/proposed/settings/` with `sections.ts` (pure data), `SettingsPage.tsx`, a draft store.

- Sections (UEM fields, invented for the prototype but plausible): **General** (organisation
  name, support contact, time zone, data retention), **Enrollment** (allowed platforms,
  BYOD on/off, enrollment terms, default device group), **Device defaults** (check-in
  interval, stale device after N days, auto-retire after N days), **Compliance** (grace
  period, actions on non-compliance), **Notifications** (who gets alerts, which events),
  **Self-service portal** (enable portal, who can request apps, approval required),
  **Admins & roles** (read-only list with roles), **Integrations** (directory sync, SIEM,
  webhooks: status only).
- One draft across all sections. A sticky save bar appears when the draft differs: "N
  changes · Discard · Review & save". Review & save shows a before → after list and saves
  with an `AuditStamp`.
- Leaving with unsaved changes asks to keep or discard.
- Each setting is findable from global search (Ctrl+K) and deep-links to its section.
- Section-to-route: `/p/settings/:section`.

### 6. Appearance

`src/proposed/appearance/appearance.ts` (model + apply), `AppearancePage.tsx`.

- One object in localStorage `uem.appearance`, applied as `data-*` attributes and CSS
  variable overrides on the Proposed shell's root element (not `<html>`), so Today is never
  affected.
- Tabs: **Theme** (light / dark / system; accent: blue default plus 5 presets; sidebar
  light or tinted), **Display** (density comfortable/compact, text size 13–16, rounded
  corners), **Accessibility** (reduce motion, higher contrast, underline links, colour-blind
  safe status colours), **Tables** (rows per page, striped rows), **Region** (time zone, date
  format, start page).
- Dark mode needs a `.dark`-style token block for the Proposed root. It is scoped to
  Proposed and must keep status colours readable. Accent presets only change `--brand` and
  `--primary`; status hues are reserved and never used as accents.
- A live preview strip on the page shows a button, a table row, a status badge and a card
  with the current choices.

### 7. Self-service portal (admin)

Ported from `C:/Projects/self-service-portal` (`src/pages/admin/*`, `src/lib/{types,
sample-data,store,diff,csv,validate}.ts`, `src/components/common/*`, `PreviewPanel`).

- Pages under `/p/portal/*`: Overview, Approvals (+ detail), Devices, Sections, Branding,
  Catalog (+ CSV import), Request form builder, Bookmarks.
- The portal store becomes `src/store/PortalContext.tsx`, mounted only in the Proposed
  branch, persisted in localStorage `uem.portal` (renamed from `ssp-state-v10`).
- `AdminShell`, `TopBar`, auth and role guards are dropped; the UEM Proposed shell and admin
  identity replace them. The publish bar stays (draft → publish → version with note, diff).
- The live device preview (macOS / iPadOS / iOS) comes with it, so the user-side portal view
  components (`src/components/portal/*`, ~3.5k lines) are copied into
  `src/proposed/portal/preview/` for the preview only.
- UI primitives are deduplicated against UEM's `src/components/ui/*`; where the portal's
  version differs, UEM's wins.
- The Home dashboard's "Pending app approvals" widget reads this store.

### 8. Workflow concept (design only, not built)

The IdP builder's model, mapped to UEM:

| IdP board | UEM workflow |
|---|---|
| Trigger: a sign-in to app X by an audience | **Trigger**: a device event (enrolled, checked in, became non-compliant, OS out of date, app request submitted, left a geofence, not seen for N days) or a schedule |
| Who: groups/people minus exceptions | **Scope**: device groups, platforms, ownership, minus exceptions |
| If: condition cards (OR of ANDs) | **Conditions**: device facts (OS version, encryption, jailbreak, compliance state, location, installed apps) |
| Then: Allow / Deny / Step up / Block device | **Actions**: notify user/admin, apply policy or profile, install/remove app, lock, restrict network, wipe (with approval), open a ticket, wait N hours, require approval |
| Rules in order, first match wins, fallback | **Branches** in order, first match wins, an Otherwise branch |
| Check access (simulate a sign-in) | **Test run**: pick a device, see which branch it takes and what would happen |

A policy can be shown as a workflow: its assignment is the scope, its settings are "apply"
actions, and compliance rules become condition → action branches. The next round decides
whether workflows are a separate object or a view of a policy.

This round ships only `/p/automation`: a Coming soon page that shows this concept as a
static diagram and a short list of example workflows.

## Calls made after the builder check (owner to confirm)

1. **Reused pages stay inside Proposed.** About 42 hard-coded links in Today pages
   (`to="/mdm/..."`, `navigate('/devices/...')`) would drop the admin back into Today. They
   go through one helper, `useConsoleHref(path)`, which returns the path unchanged in Today
   and `/p` + path in Proposed. This touches Today files, but Today's behaviour is unchanged.
   The anti-goal "no changes to Today" means no change in Today's *behaviour or look*.
2. **Appearance reaches dialogs and menus.** Radix portals render outside the shell, so
   `ProposedShell` puts the appearance classes and `data-*` attributes on `<html>` on mount
   and removes them on unmount. Today never carries them. Dark mode, accent and density apply
   to every page shown inside Proposed, reused pages included. Density and text size work
   through CSS variables (root font size and a spacing scale), not per-component edits.
3. **Settings save to a draft and an audit stamp. Three of them drive behaviour:** "stale
   device after N days" (Home widgets), "approval required" and "enable portal" (the
   Self-service portal section). The rest persist only.
4. **One device list.** The portal's Devices page shows UEM's own Apple devices
   (`deviceInventory`), with the portal's columns added (synced version, last sync). The
   portal's own sample devices are dropped, so counts agree everywhere. Approvals and Catalog
   keep the portal's seed data. Requesters are mapped to UEM device users where the names
   allow. The portal store is mounted at the top of the Proposed branch, so Home can read it.
5. **Templates hand off a real draft.** The Windows wizard and `ConfigProfileEditorV2` get
   optional `initialDraft` props and an optional `onSaveAsTemplate`. Today passes neither,
   so it is unchanged.
6. **Moving widgets works by pointer and by keyboard.** Pointer drag, plus Move left / right
   / up / down in each widget's menu in Customize mode (also the keyboard path). Resize uses
   a handle and a span menu.
7. **Ctrl+K finds** rail rows, settings, devices (by name and serial) and policies/profiles
   (by name), from seed data.

## Order of work

1. Switch, Proposed shell and rail (reusing existing pages), global search.
2. Appearance (it paints everything after it).
3. Home dashboard: engine, then widgets, then Customize, themes, layouts.
4. Self-service portal admin.
5. Templates.
6. Settings.
7. Automation Coming soon page.

Each step is verified in the browser before the next starts.

## Left to the builder

- File layout inside `src/proposed/`, component splits, test file names.
- Exact widget visuals (chart type per widget) within DESIGN.md's colour rules.
- Seed values for new metrics, as long as they agree with existing device seed data.
- Copy for Coming soon and empty states (plain, no marketing voice).
