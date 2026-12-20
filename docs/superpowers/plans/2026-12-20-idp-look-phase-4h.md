# IDP Look Phase 4h: Settings and Getting started. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under Look = IDP, the four Settings screens and Getting started use the IDP list, form and checklist patterns from 4a–4g. Current stays byte-identical. This closes the §7 screen list.

| Screen | File | Kind |
|---|---|---|
| Organization | `src/pages/settings/Organization.tsx` | 3 section cards, each saves on its own |
| Admins and roles | `src/pages/settings/AdminsRoles.tsx` | line tabs: admins table + raw ⋯ menu + approvals card; role cards |
| Integrations | `src/pages/settings/Integrations.tsx` | grouped card grid (`handle.wide`) |
| Agent deployment | `src/pages/settings/AgentDeployment.tsx` | tiles, coverage bar, package cards, versions table, switch card |
| Getting started | `src/pages/gettingStarted/GettingStarted.tsx` + `src/components/gettingStarted/{PlatformQuestion,StepRow,SetupSheet}.tsx` | platform question, then a checklist with a setup sheet |

**Architecture:** inline `idp:` classes and `useIsIdp()` branches, as in 4e–4g. No new shared component. Parts used: `RowMenu`, `EmptyState compact` (`components/common`); `IDP_CHOICE_ON/OFF`, `IDP_FOCUS` (`components/ui/look`). The sheet width comes from `--sheet-w` (560px under IDP, `index.css`).

**Tech Stack:** React 19, Vite, Tailwind v4, shadcn/Radix, vitest (node, `renderToStaticMarkup`).

**Spec:** `docs/revamp/05-idp-look-plan.md` §5.4, §6, §7 (rows "People, Reports, Audit log, Settings": same list and form patterns; "Getting started": IDP checklist rows and slider styling), §8.

## Owner decisions

- **Scope (20 Dec 2026):** Settings (Organization, Admins and roles, Integrations, Agent deployment) and Getting started. Agreed when 4g was split.
- **Carried from 4e–4g:** red only for errors, failures and Critical; other levels grey, success brand; cards flat (`idp:shadow-none`); banners `idp:rounded-lg idp:border-border-subtle`; tabs carry no counts; icon tiles in section heads go neutral (4g ruling on Report tiles).
- **Brand plus grey, no per-section hues** (standing).

## Global Constraints

- **Current is pixel-identical:** only `idp:` classes, tokens, or `useIsIdp()` branches. Attributes that change markup are set under IDP only.
- **One solid button per view, in every state.** Tables left-aligned, only the action column centred, its header sr-only under IDP. Inline status is dot + label. Tabs carry no counts.
- **Disabled Save/Continue stay as they are.** §5.4's "never disabled" was not applied in 4a–4g (CreatePolicy, ScheduleReport, Welcome keep `disabled`); applying it here alone would make Settings the odd one out. Left for a cross-screen pass.
- **Wording unchanged** unless a step says so.
- **Gate:** `npx tsc -p tsconfig.app.json --noEmit && npm run lint && npx vitest run && npm run build`; lint warnings stay at 31.
- **Tests:** the 4g pattern: `vi.hoisted` env, mock `useIsIdp` (`@/lib/look`) and `useEmptyTenant` (`@/lib/designVariant`), `MemoryRouter`; mock `useGettingStarted` (`@/lib/useGettingStarted`) to set platforms and done steps. Pin Current with `currentMarkup()` and normalise `radix-_R_…_` ids. Run pins with `CI=true` so a missing snapshot fails. After a run, stage newly written pins, then `git checkout -- ':(glob)src/**/__snapshots__/*.snap'`.
- **Never push** without the owner's word.

## Review Focus

1. **One solid per view when several things are open:** Organization with Profile in edit and Session dirty at once; Admins with three pending approvals; Getting started on a fresh checklist where every required step is "Required".
2. **The solid Save hand-off on Organization:** after the card holding it saves or cancels, the other open card's Save becomes the solid one.
3. **Getting started's two states:** no platforms (question, no Cancel), platforms set (checklist), and Change platforms (question with Cancel); the checklist's solid follows the first required step as steps are marked done.
4. **Admins row menu:** Reset MFA disabled when MFA is "Not set up"; Remove admin is the red item set apart and still opens the confirm; your own row has no menu.
5. **Current identity** on all five routes, sample and empty tenant, Roles tab, Organization in edit, the platform question, and the setup sheet open.

---

### Task 0: Base

Branch `claude/idp-look-phase-4h` from `main` at `951b05b`.

### Task 1: Pin today's look

- [ ] Create a test file next to each page (`src/pages/settings/*.test.tsx`, `src/pages/gettingStarted/GettingStarted.test.tsx`). Pins (Current): Organization; Admins and roles (sample, empty, `?tab=roles`); Integrations (sample, empty); Agent deployment (sample, empty); Getting started (no platforms; Windows + iOS with no steps done; same with every required step done).
- [ ] Run the new files with `CI=true` after writing them once. Expected: pass; no `idp:` in the snapshots.
- [ ] Commit "Pin Settings and Getting started Current markup".

### Task 2: Organization

**Interfaces:** Produces `export function solidSave(owner: OrgCard | null, me: OrgCard): 'default' | 'outline'` and `export type OrgCard = 'profile' | 'session'` in `Organization.tsx`.

- [ ] Tests (RED), IDP: section cards flat; icon tile `idp:bg-muted idp:text-muted-foreground`; footer band `idp:bg-muted idp:border-border-subtle`; read rows' dividers `idp:divide-border-subtle`. `solidSave(null, 'profile') === 'default'`, `solidSave('profile', 'profile') === 'default'`, `solidSave('profile', 'session') === 'outline'`.
- [ ] Code: `Organization` keeps `owner: OrgCard | null`; a card claims it when it opens (Edit, or the first change on Session) if no one holds it, and releases it on Save or Cancel. Each card's Save uses `idp ? solidSave(owner, me) : 'default'`. When the holder releases while the other card is still open, the other card claims it.
- [ ] Commit "Organization under IDP: flat section cards, one solid Save".

### Task 3: Admins and roles

- [ ] Tests (RED), IDP: the Admins tab shows no count; the ⋯ column is a `RowMenu` labelled "Actions for {name}" with Reset MFA (disabled when "Not set up") and Remove admin (`danger`); the header "Actions" is sr-only; MFA dot On `idp:bg-brand`, Not set up `idp:bg-gray-500`; Approve is `outline` under IDP (no solid on the page); table card, approvals card and role cards flat; the stamp banner `idp:rounded-lg idp:border-border-subtle`; the Approvals icon tile neutral; empty tenant's "You're the only admin" is `compact`.
- [ ] Code as tested; `MFA_DOT` gains the `idp:` classes. The confirm dialog is unchanged.
- [ ] Commit "Admins and roles under IDP: row menu, no tab count, brand MFA".

### Task 4: Integrations and Agent deployment

- [ ] Tests (RED), IDP:
  - Integrations: cards flat; `INTEGRATION_DOT` Connected `idp:bg-brand`, Needs attention `idp:bg-gray-500`, Not connected unchanged; the test-event banner `idp:rounded-lg idp:border-border-subtle`; no solid button. Connected cards keep the brand icon tint (status emphasis, as Directory in 4g).
  - Agent deployment: package, coverage, versions and switch cards flat; version dot Current `idp:bg-brand`, Outdated `idp:bg-gray-500`; the switch card's stamp band `idp:bg-muted idp:border-border-subtle`; the command block `idp:border-border-subtle`; empty tenant's "No agents installed yet" is `compact`; no solid button.
- [ ] Code as tested (`INTEGRATION_DOT` in `src/data/settings.ts`).
- [ ] Commit "Integrations and Agent deployment under IDP: flat cards, brand and grey dots".

### Task 5: Getting started

**Interfaces:** `StepRow` gains `primary?: boolean` (default false); the page passes `primary` to the first step whose status is `attention` and that has no `to`.

- [ ] Tests (RED), IDP:
  - Checklist: the step cards flat with `idp:divide-border-subtle`; Done mark `idp:text-brand`, Required mark `idp:text-foreground` (red kept in Current); with Windows + iOS and nothing done, exactly one solid "Set up" and it is in the first required row; with that step done, the solid moves to the next required row; with all required done, no solid.
  - Platform question: tiles use `IDP_CHOICE_ON` when picked, `IDP_CHOICE_OFF` otherwise, plus `IDP_FOCUS`; the heading `idp:text-xl idp:font-bold`; one solid (Continue).
  - Setup sheet: `SheetContent` gets `idp:sm:max-w-(--sheet-w)` (checked in the browser; the sheet portals).
- [ ] Code: `StepRow` button variant is `primary ? 'default' : 'outline'` under IDP, today's `attention ? 'default' : 'outline'` in Current.
- [ ] Commit "Getting started under IDP: one solid step, IDP choice tiles, 560 sheet".

### Task 6: Check and review

- [ ] Browser, Current: strip `idp:` and compare computed styles on all five routes (sample and empty tenant, Roles tab, Organization in edit, the platform question, a setup sheet open). Expected: 0 differences.
- [ ] Browser, IDP: Review Focus 1–4 by hand. Restore localStorage (including the Getting started key).
- [ ] Gate. Expected: all pass, 31 lint warnings.
- [ ] Fresh Opus review; one test-first fix pass.
