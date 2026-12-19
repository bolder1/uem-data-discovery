# 05 · The IDP look for UEM: revamp plan

*Status: agreed with the owner on 18 Dec 2026. No product code has been changed yet.*
*Inputs: the IDP Policy Engine prototype (`C:\New folder\IDP Policy Engine`, `main`), and this repo's revamp branch `claude/uem-product-revamp-9b8bc0`, including its uncommitted onboarding work.*

## 1. Intent

Stakeholders want the UEM console to feel like a sibling of the IDP Policy Engine, so that an admin who knows one miniOrange console can find their way around the other. The brand colour stays **blue**.

**Scope is the look only, for now.** UEM keeps its own navigation, screens, flows and policy model. It takes from the IDP:

- the shell
- the design tokens
- the component anatomy
- the page anatomy

### Goals

- Any UEM screen reads as part of the same product family as the IDP. The tells are the type, the rail, the page head and toolbar, tables, pills, the save bar and the empty states.
- One blue does the IDP's two colour jobs, told apart by weight: **solid** for the primary action and **tint** for selection.
- Stakeholders can switch between the current look and the IDP look on any screen.

### Non-goals (for now)

The IDP's policy model is out of scope:

- the rule chain builder, with Who → When → Then and a fallback
- the test tool ("Check access", which would become "Test a policy")
- the libraries
- Review changes as a step before publishing
- versions and the change log

These are listed under *Later* (§8).

UEM's job-based navigation (`ProposedNav`) also stays. The IDP's navigation groups (Directory, Access, Libraries, Monitoring) are not copied.

### Anti-goals

- **Two colours that mean the same thing.** If the primary button and a selected card look alike, the look has failed.
- **Losing UEM's accessibility rules.** Status must never depend on colour alone.
- **Two styling systems in one app.** The IDP's own CSS kit is not copied in.

## 2. Concept and use-case mapping (reference only, not built now)

This mapping is recorded so the later "model" phase can start from it. In this phase it only guides naming and layout.

| IDP Policy Engine | UEM equivalent |
|---|---|
| A policy is ordered rules (who, when, decision) plus a fallback ("Nothing else matched") | A data protection or device control rule: who, when, then Block / Warn / Monitor, plus a default action |
| Decision: Deny, First factor or Multifactor | Mode: Block, Warn or Monitor |
| Check access: pick a user, app and conditions; see which policy and rule decided, and why | Test a policy: pick a user and device and an action ("copy a PAN file to USB"); see which policy and rule decides, and why |
| Denial reasons (admin only) and the end-user deny page | The block reason (admin only) and the endpoint's block notification |
| Libraries (Zones, Device profiles, Risk signal profiles, Hooks), each with "Used by" | Classifiers, Rule dictionary, smart device groups, locations, app categories |
| Templates gallery → builder | The policy catalog and templates (`data/policyCatalog.ts`) → Create policy |
| Review changes, change log, versions | `AuditStamp` and the audit log; versions are new |
| Migrating old policies, with "Under review" | Per-OS policies moving into All policies |
| Sign-in activity | Incidents and the Event explorer |
| Devices (`admin/devices-live.tsx`, `device-page.tsx`) | Devices: the closest overlap, and the first candidate for reuse later |

**Where they don't map:**

- Apple profiles and Windows configuration policies are settings, not rules, so they don't fit a rule chain.
- Incident triage has no counterpart in the IDP.
- Enrollment and onboarding are UEM's own.

## 3. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | **Re-token UEM's own kit (Tailwind v4 + shadcn) to IDP values, build the missing IDP pieces in the same kit, and put it all behind a "Look: Current / IDP" prototype switch** | Every screen picks up the look through shared tokens and components. Stakeholders can compare on the same screen. It costs a little more than replacing outright. |
| B | The same as A, without a switch | Slightly faster, but nothing to compare against. It also changes things under the onboarding work while that is still in progress. |
| C | Copy the IDP's `kit.tsx` and CSS sheets, then move screens onto them | The highest fidelity, but it leaves two styling systems and means rewriting every screen. Too much for a look-only change. |

The owner picked A. Switching rather than deleting is also how the IDP works ("hide, don't delete").

## 4. Decisions (agreed)

1. **The scope is the look only** (§1).
2. **Blue roles: solid versus tint.**
   - This mirrors the IDP's shipped look (the rebrand), which uses solid orange for the action and blue tint for selection. Only the action colour changes.
   - One hue throughout: UEM's `#2563eb`, not the IDP's `#0d6efd`.
   - **Solid** blue replaces the IDP's four orange jobs:
     - the one filled primary button per view
     - the rail's active edge
     - the "New" badge
     - the line-tab underline
   - **Tint** marks selection:
     - selected cards, chips and options get a light fill with a blue outline
     - ticks, toggles, links and the focus ring are blue
   - **One solid button per view** is the rule that keeps the primary action clear.
3. **Type: DM Sans and the IDP scale.**
   - H1 20/700, H2 16/600, H3 14/600, body 14/400, label 14/500, table head 13/500, pill 12/500.
   - The smallest size is 12px. No uppercase, no letter-spacing, sentence case.
4. **Rail: dark navy, as in the IDP** (`#1e2c38`). The active row is darkened and carries a solid blue edge.
5. **Status: UEM's dot plus label, inside the IDP's pill.**
   - The pill is 12/500, padded 2×8, with a 6px radius.
   - It has a tinted background and a small dot. This deliberately overrides the IDP's "no dots" rule, so that colour is never the only cue.
6. **Extra palettes are dropped.** The IDP's template, data-viz and identity colours don't come across.
   - Charts use blue shades and greys.
   - Red, amber and green only ever mean status.
7. **Sizes and corners follow the IDP.**
   - Tables: 52px rows, a 44px header, no outer box, no vertical lines.
   - Controls are 40px high (34 small, 46 large).
   - Corners are 4 (checkbox), 6 (controls and pills), 8 (cards and menus) and 12 (dialogs).
   - Nothing has a shadow at rest. Menus, popovers and dialogs float with a shadow.
8. **UEM's behaviour rules stay.**
   - Multi-step work goes on its own page with a Stepper.
   - Sheets and drawers are read-only.
   - Status is a dot plus a label.
   - Tables are left-aligned, with only the action column centred.
   - Copy, number and button rules from the IDP that don't conflict with these are adopted (§5.4).

## 5. Design system

### 5.1 How the switch works

- A new `useLook()` (values `current` and `idp`, stored in localStorage as `uem-look`, default `current`) joins the switches in `lib/designVariant.ts`. It is shown in the sidebar's `NavDesignSwitch` as "Look: Current / IDP".
- `AppShell` sets `data-look="idp"` on `<html>`.
- `src/index.css` gets a `[data-look='idp'] { … }` block that overrides the existing CSS variables. Tailwind v4's `@theme inline` reads those variables, so most components restyle with no code change.
- **Not everything restyles from variables alone.** The revamp has about 580 raw Tailwind palette classes (`bg-blue-600`, `text-emerald-*` and so on) in 77 files, about 55 arbitrary `text-[10px]` and `text-[11px]` sizes, and fixed heights and corners such as `h-9`. So Phase 1 includes a mechanical sweep that swaps these for semantic tokens (for example `bg-brand`, `text-success`, `text-2xs`, `h-ctl`). Under `Current`, each token keeps today's exact value, so the current look stays pixel-identical. Under `IDP`, the same tokens take the IDP values; for example `text-2xs` becomes 12px.
- **The font needs runtime wiring.** `--font-sans` lives in `@theme inline`, so it doesn't change at runtime. Point it at a runtime variable (`--look-font`) that `[data-look='idp']` sets to DM Sans.
- **Light only.** `index.css` declares a `dark` variant, but nothing in the app turns it on. The IDP look is light only, like the IDP.
- **It applies with the Proposed nav.** The Current nav mirrors today's live console, so it always keeps the current look. The cases to check are therefore Look × Tenant data × Onboarding, each with the Proposed nav.
- Where the anatomy differs, a component reads `useLook()` and renders the IDP shape. Examples: the rail, the pill with its dot, line tabs, the page toolbar.
- Once stakeholders sign off, the default flips to `idp`. `current` stays available until the owner retires it.

### 5.2 Token map (`[data-look='idp']`)

**Source of truth in the IDP:** `src/brand/rebrand.css` (the shipped look, pinned by `SHOWCASE`), then `console-theme.css`, then `tokens.css`. Ignore `appearance.css` and `dark-theme.css`: they are Design-only experiments.

Values marked *(builder's call)* are derived, and need checking in the browser.

| Role | Token(s) | Value |
|---|---|---|
| Brand, solid | `--brand`, `--primary`, `--ring` | `#2563eb` |
| Brand hover / pressed | new `--brand-hover`, `--brand-active` | `#1d4ed8` / `#1e40af` |
| Text on brand | `--primary-foreground` | `#ffffff` |
| Selection tint (fill / outline / text) | new `--selected`, `--selected-border`, `--selected-foreground` | `#eff6ff` / `#bfdbfe` / `#1d4ed8` |
| Hover (menu items, ghost and outline buttons) | `--accent`, `--accent-foreground` (shadcn's hover token) | neutral `#f1f3f5` / `#212529`. It stays grey so that a hovered row never looks selected. |
| Focus halo | new `--focus-halo` | `rgba(37,99,235,.2)` |
| Page | `--background`, `--card` | `#ffffff` |
| Sunken (tiles, table head, row hover) | `--muted`, `--secondary` | `#f8f9fa` |
| Inset (neutral pills, secondary buttons, switch track) | new `--surface-inset` | `#f1f3f5` |
| Text, primary / secondary / tertiary / muted / placeholder | `--foreground`, `--muted-foreground`, new `--text-tertiary`, `--text-placeholder` | `#212529` / `#495057` / `#5c636a` / `#646c75` / `#6c757d` |
| Borders, subtle / default / strong | new `--border-subtle`, `--border`, `--input`, new `--border-strong` | `#eef0f2` / `#dee2e6` / `#dee2e6` / `#ced4da` |
| Rail | `--sidebar`, `--sidebar-foreground`, `--sidebar-accent` | `#1e2c38`, light text *(builder's call, from the IDP's `rebrand.css`, falling back to `console-theme.css`)*, active row `rgba(0,0,0,.4)` with a 3px `--brand` edge |
| Status, positive | `--success` and ramp | bg `#e8f5ee`, fg `#146c43` |
| Status, notice | `--warning` and ramp | bg `#fff6e0`, fg `#7a5a00` |
| Status, negative | `--danger`, `--destructive` and ramp | bg `#fcebec`, fg `#b02a37`; solid `#dc3545` only inside a destructive confirm |
| Status, neutral | ramp | bg `#f1f3f5`, fg `#495057` |
| Status, info | ramp | the selection tint (`#eff6ff` / `#1d4ed8`) *(builder's call)* |
| Charts | `--chart-1..5` | blue `#2563eb`, `#60a5fa`, `#93c5fd`, then greys `#6c757d` and `#ced4da` *(builder's call)* |
| Radii | `--radius-sm/md/lg/xl` | 4 / 6 / 8 / 12 |
| Font | `--font-sans` | DM Sans (`@fontsource/dm-sans`), falling back to the system font |
| Type sizes | new `--fs-xs..3xl` | 12 / 13 / 14 / 16 / 18 / 20 / 24 |
| Spacing | Tailwind's default 4px scale | matches the IDP's 2…80 steps; no new tokens needed |
| Control height | new `--ctl-sm/md/lg` | 34 / 40 / 46 |
| Table | new `--row-h`, `--head-h` | 52 / 44 |
| Shell | sidebar width / top bar height | 235 / 52 |
| Motion | new `--dur-fast`, `--dur-normal`, `--ease-standard` | 120ms, 200ms, `cubic-bezier(.2,0,0,1)`; reduced motion respected |

### 5.3 Page rhythm

- The page is a 10-column grid with 16px gaps and 32/32/56px padding (24/20/48px at 1120px and below).
- 40px from the page head to the toolbar, 28px from the toolbar to the list, and 24px between sections.
- Wide pages (`handle.wide`) keep their full width.

### 5.4 Rules adopted from the IDP (where they don't clash)

- **One solid blue button per view.** Other buttons are grey. Destructive triggers are neutral, and red appears only inside the confirm.
- Each number appears once per view. Tabs never carry counts. "N of M" shows only while a filter narrows the list.
- Pills are never buttons. Filter chips are the clickable ones.
- Save is never disabled; when it can't save, it says why next to it.
- Confirm dialogs have at most two equal-width buttons.
- Errors appear under the field.
- Copy is in sentence case, in plain admin language. Buttons are verbs and labels are nouns, with no sentences explaining the UI.
- The words "AI" and "assistant" are not used in the UI. *(This resolves the open question in `04-phased-roadmap.md`; the owner should confirm it.)*

## 6. Component inventory

`ui/*` are the shadcn primitives; `common/*` and `layout/*` are UEM's own. "Reuse" means the tokens alone are enough. "Adapt" means its anatomy changes under the IDP look. "New" means it is built in UEM's kit.

### Reuse (tokens only)

- **ui:** card, checkbox, dialog, alert-dialog, dropdown-menu, popover, scroll-area, separator, skeleton, textarea, tooltip, label, progress.
- **common:** `MaskedSecret`, `AuditStamp`, `Counter`, `OsLogo`, `ProviderIcon`, `CrumbSwitcher`, `DiscardDraftDialog`.

### Adapt

| Component | IDP anatomy to apply |
|---|---|
| `ui/button` | Variants: primary (solid blue), secondary (white outline, grey hover — owner, 19 Dec 2026), ghost, link, danger (outline). Heights 34/40/46. |
| `ui/badge` and `common/badges` (`StatusDot` and the status badges) | One pill shape: tinted, 6px corners, no visible border, **no dot** (owner, 19 Dec 2026, replacing decision 5's dot). Inline status without a pill keeps dot + label. |
| `ui/tabs` | Two kinds. Line tabs (blue 2px underline) divide a page; segmented tabs switch a control. No counts. |
| `ui/table` | Grey 44px header band, 52px rows, hairline dividers, **1px frame with 8px corners** unless a card or box already frames it (owner, 19 Dec 2026). Left-aligned, action column centred. |
| `ui/input`, `ui/select`, `ui/switch` | 40px controls, 6px corners, blue focus ring with halo, blue switch with an inset-grey track. |
| `ui/sheet` | IDP slider styling: right side, 560 by default. Stays read-only. |
| `common/PageHeader` | IDP page head: optional back crumb, 20/700 title, caption of at most two lines, actions on the right. |
| `common/EmptyState` | IDP empty state: picture or icon, title, one line, one action, plus a `compact` version. |
| `common/SummaryCard` | IDP tile: grey card, no border, number once. |
| `common/Stepper` | IDP "Step 2 of 4" header. Next is never disabled; the reason shows under the question. |
| `layout/Sidebar` and `ProposedNav` | Navy rail with sections that fold; the section holding the current page always stays open; active row with a blue edge; "New" badge. |
| `layout/Topbar` | 52px top bar on IDP surfaces. |
| `layout/PageFooter` | Becomes the IDP save bar: sticky, aligned to the form column, appears only once something has changed. |

### New (in `common/`)

| Component | Purpose |
|---|---|
| `PageBar` | One toolbar row: search first, then filters; view switch and Columns menu on the right, with the solid button last. |
| `FilterTabs` | Segments such as All · Active · Draft. |
| `RowMenu` | The ⋯ menu as the last (centred) column. |
| `Pager` | "1–8 of 19". The list fits the window. |
| `BulkBar` | A dark bar that rises from the bottom while rows are selected: count, actions, ✕. Esc clears the selection. |
| `NoMatches` | "No {things} match "q"" with Clear. |
| `Note` | A static side note: white card, blue heading. |
| `Callout` | A warning with a tinted fill. |
| `ReviewChanges` | Added / Changed / Removed sections, used on review steps. The look only; it is not a publish flow. |

## 7. Screen by screen

Each screen is first checked under `Look: IDP` with sample data and with the new-tenant data, then compared with `Current`.

| Screen | Changes under the IDP look |
|---|---|
| Shell (rail, top bar, account menu) | Navy rail, DM Sans, 235/52 shell, blue active edge |
| Home | Tiles, Needs attention and Recent activity on IDP surfaces; pills with dots; one solid button |
| Incidents (inbox, Quarantine, Event explorer) | PageBar, FilterTabs, IDP table, BulkBar, read-only sheet |
| All policies, Automations | PageBar and IDP table; "New" badge where something is new |
| Create policy, Create automation, Create device group, Schedule report | Stepper header, IDP fields, save bar, ReviewChanges on the review step |
| Windows policy wizard and editor, Apple profile editor | IDP fields, Note side panel, save bar |
| Devices (list, detail, groups, patches, activity) | IDP table and pager; device detail head with line tabs |
| Enroll devices | IDP platform list and steps; Callout for missing prerequisites |
| Onboarding (Welcome, Guided setup) | IDP type and controls; one solid button per step. **Starts only after the onboarding session has committed.** |
| Cloud apps, Data (Overview, Findings, Sources, Scan jobs) | PageBar, tiles, IDP table |
| People, Reports, Audit log, Settings | Same list and form patterns |
| Getting started | IDP checklist rows and slider styling |

## 8. Phasing

The work is done in small steps, reviewed together in the browser. Each step lands behind `Look: IDP`.

| Phase | What lands | Done when |
|---|---|---|
| **0. Consolidate** | The onboarding session commits its work on `claude/uem-product-revamp-9b8bc0`. This plan doc is merged into that branch. **Nothing is built on an uncommitted tree:** Phase 1 waits until the owner confirms the onboarding work is committed. | One branch holds everything; the app runs on one localhost. |
| **1. Foundation** | The `useLook` switch, the token block (with `--selected` kept separate from `--accent`), DM Sans wired at runtime, radii and sizes, and the sweep that swaps hardcoded classes for tokens | Flipping the switch changes colour, type and size everywhere; `Current` is pixel-identical to before. |
| **2. Primitives** | Adapt button, badge/pill, tabs, table, input/select/switch, sheet | A component page or a sample screen shows each one in both looks. |
| **3. Shell and patterns** | Navy rail, top bar, page head, PageBar, FilterTabs, RowMenu, Pager, BulkBar, save bar, empty states, Note, Callout, ReviewChanges | All policies looks like an IDP list page. |
| **4. Screen pass** | The screens in §7, in this order: Home, All policies, Incidents, Devices, Create policy, Enroll, Onboarding, then the rest | Each screen has been reviewed with the owner. |
| **5. Sign-off** | Default flips to `idp`. DESIGN.md is updated to the IDP look, and `Current` is kept behind the switch. | Stakeholders approve. |
| **Later: the model** | Rule chain builder, Test a policy, libraries, Review before publish, versions | Only when the owner reopens the scope (see §2). |

## 9. One localhost app, then push

1. **One branch.** `claude/uem-product-revamp-9b8bc0` is the single line of work.
   - The onboarding session commits there first.
   - This session's branch (`claude/suspicious-pascal-643b74`), which holds only this doc, is merged into it.
   - Any other sessions' branches are merged in only when the owner asks.
   - Phases 1–5 are built on that branch.
2. **One app.** It runs from that branch's worktree with `npm run dev` at http://localhost:5173 (`.claude/launch.json`, entry `dev`).
   - The prototype switches (Navigation, Tenant data, Onboarding, Look) let one app show every variant, so nothing needs a second server.
3. **Gate before each step is called done.** Run these:
   - `npx tsc -p tsconfig.app.json --noEmit`
   - `npm run lint`
   - `npm test`
   - `npm run build`
   - a click-through in the browser, under both looks and both tenant datasets
4. **Push only when the owner says so.**
   - First list what is on localhost but not yet pushed.
   - Then push the branch and open a PR into `main`.
   - `vercel.json` is present, so a preview deploy follows from there.

## 10. Left to the builder

- Exact rail text colours and the hover states, taken from the IDP's `rebrand.css`.
- How the sweep in Phase 1 is done (a codemod or by hand), as long as `Current` stays pixel-identical.
- The chart blue shades and the info ramp (marked *builder's call* in §5.2).
- Whether `PageBar` and the others live in `common/` or in a `common/idp/` folder.
- Small spacing fixes where Tailwind's classes and the IDP's rhythm differ.
