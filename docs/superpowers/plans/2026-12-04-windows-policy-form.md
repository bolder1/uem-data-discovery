# Windows Management Policy Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the copied live Windows policy wizard with the revamped flow: a list page, a five-step full-page create form, and a policy detail page with edit-in-place cards, all driven by one settings schema.

**Architecture:** One schema file defines every setting once (control type, options, dependencies, Advanced flag, the live settings it covers). Pure functions in `src/lib/windowsPolicy.ts` derive visibility, managed settings, status and overrides from it, and are unit tested. A new `WindowsPolicyContext` holds the policies in session. The three pages render from the schema through two shared components: `SettingRow` and `CategoryEditor`.

**Tech Stack:** React 19, TypeScript, react-router-dom 7 (data router, `useBlocker`), Tailwind 4 + shadcn `src/components/ui/*`, lucide-react. Vitest is added for the pure logic only.

**Spec:** `docs/superpowers/specs/2026-12-04-windows-policy-form-design.md` (approved 2026-12-04). Executors read both documents. Spec section names are cited as §Name.

## Global Constraints

- Follow DESIGN.md and CLAUDE.md. Table content and headers are LEFT-aligned (never `text-right`; numbers keep `tabular-nums`). Only the action column is `text-center`.
- Status = dot + label (`StatusDot` from `@/components/common`). Never colour alone.
- Every save shows `AuditStamp` (`at`, `by`). The current user is `'gautam'`, as in the other stores.
- Use skeletons, not spinners. No modals for multi-step work. Dialogs are only for confirmations (remove category, delete policy, discard).
- Reuse `PageHeader`, `Stepper` (`Step = { key, label, description? }`), `DiscardDraftDialog` (`blocker`, `what`), `DiscardChangesDialog`, `EmptyState`, `AuditStamp`, and the `ui/*` primitives. Don't restyle them.
- A setting absent from a category's values = **Not configured**. Any present value is managed, even if it equals the Windows default (§Configured vs not configured).
- A hidden (show-when false) setting is never saved: `effectiveSettings` drops it.
- At most 12 non-Advanced controls per section in the worst case, with every condition true (§③ Configure).
- Version note only on `minOs: 11` rows, shown as a small "Windows 11" tag. No "10+" tags anywhere.
- Every live setting in spec Appendix A is covered by a schema `liveSource` (enforced by test).
- Category labels: App Catalog, Kiosk, Device Restrictions, OS Updates, BitLocker, Defender, Passwords & Lock Screen, Certificates.
- Routes: `/mdm/windows/policies`, `/mdm/windows/policies/new`, `/mdm/windows/policies/:policyId`.

## Review Focus

1. **A parent setting is changed after its dependent settings were filled in** (e.g. WSUS → Windows Update after entering a URL). The hidden values must not appear on Review or the detail page and must not be saved. They stay in the draft only, so switching back restores them. → test `effectiveSettings drops values whose showWhen is false` (Task 1).
2. **A category is unticked in step ② after it was configured.** It must not be saved, and Review must not list it. Re-ticking it before saving restores the draft values. → test `buildPolicy omits categories not chosen` (Task 1).
3. **The policy name duplicates another one, differing only in case or spaces.** Expect it to be blocked with "A policy with this name already exists". → test `isNameTaken is case- and whitespace-insensitive and ignores the policy itself` (Task 1).
4. **A number field is cleared, gets a negative number, or gets text.** An empty field means Not configured; anything below the setting's `min` (default 0) shows an inline error and blocks Next/Save. → test `parseNumberInput` (Task 1).
5. **Kiosk single-app mode points at an app that is later removed from App Catalog, or App Catalog is unticked.** Review and the detail page should warn "Kiosk app is not in this policy's App Catalog". → test `kioskAppProblem` (Task 1).

---

## File map

| File | Responsibility |
|---|---|
| `src/data/windowsPolicySchema.ts` | Types + the 8 category definitions (§Settings model) |
| `src/data/windowsLiveInventory.ts` | Appendix A labels as a `string[]` (the coverage checklist) |
| `src/data/windowsPolicies.ts` | 3 seed policies |
| `src/lib/windowsPolicy.ts` | Pure logic: visibility, effective/managed settings, status, overrides, name check, number parsing, reorder, kiosk check |
| `src/lib/windowsPolicy.test.ts`, `src/data/windowsPolicySchema.test.ts` | Unit tests |
| `src/store/WindowsPolicyContext.tsx` | In-session store + provider |
| `src/components/windowsPolicy/SettingRow.tsx` | Renders one setting by `kind`, with the Configured marker, Clear and errors |
| `src/components/windowsPolicy/CategoryEditor.tsx` | One category's section cards + section index + Advanced groups |
| `src/components/windowsPolicy/ManagedSummary.tsx` | Read-only list of managed settings for a category (Review + detail) |
| `src/components/windowsPolicy/PolicyStatusBadge.tsx` | Active / Off / Not assigned, dot + label |
| `src/pages/windowsPolicy/WindowsPoliciesList.tsx` | List page |
| `src/pages/windowsPolicy/WindowsPolicyWizard.tsx` | 5-step create flow |
| `src/pages/windowsPolicy/WindowsPolicyDetail.tsx` | Detail page, edit-in-place cards |
| Modify `src/App.tsx`, `src/components/layout/Sidebar.tsx` | Routes, provider, nav entry |
| Delete `src/pages/applicationManagement/ApplicationPolicies.tsx` | The old copy (§Where it lives) |

Device groups come from the existing `deviceGroups` in `src/data/directory.ts` (count = `members.length`). *Plan call:* the Kiosk seed uses "Shared kiosks" (`dg-kiosks`), since the directory has no "Default Device Group" and adding one would change other screens' scope pickers.

---

### Task 1: Test runner, schema types and policy logic

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`), `vite.config.ts` (add `test: { environment: 'node' }`, with `/// <reference types="vitest/config" />`)
- Create: `src/data/windowsPolicySchema.ts` (types only in this task, plus `CATEGORIES: CategoryDef[] = []` for now), `src/lib/windowsPolicy.ts`, `src/lib/windowsPolicy.test.ts`
- Also commit: `docs/superpowers/specs/2026-12-04-windows-policy-form-design.md`, this plan

**Interfaces:**
- Produces (in `windowsPolicySchema.ts`):
  ```ts
  export type CategoryId = 'appCatalog'|'kiosk'|'restrictions'|'osUpdates'|'bitlocker'|'defender'|'passwords'|'certificates'
  export type Value = string | number | boolean | string[]
  export type ControlKind = 'toggle'|'select'|'multiselect'|'number'|'text'|'chips'|'time'|'checkbox'|'appList'|'certList'|'ruleList'
  export interface Option { value: string; label: string }
  export interface Condition { setting: string; in: Value[] }              // same-category setting id
  export interface SettingDef { id: string; label: string; kind: ControlKind; options?: Option[]; unit?: string; min?: number; max?: number; required?: boolean; advanced?: boolean; minOs?: 11; showWhen?: Condition; help?: string; warning?: string; liveSource: string[] }
  export interface SectionDef { id: string; title: string; description?: string; settings: SettingDef[] }
  export interface CategoryDef { id: CategoryId; label: string; description: string; icon: LucideIcon; sections: SectionDef[] }
  export type CategorySettings = Record<string, Value>
  export interface WindowsPolicy { id: string; name: string; description: string; order: number; enabled: boolean; categories: Partial<Record<CategoryId, CategorySettings>>; groupIds: string[]; audit: { at: string; by: string } }
  export type PolicyStatus = 'active' | 'off' | 'notAssigned'
  export const CATEGORIES: CategoryDef[]
  export function categoryById(id: CategoryId): CategoryDef
  ```
- Produces (in `src/lib/windowsPolicy.ts`; every function takes `cat: CategoryDef` explicitly, so tests can pass fixtures):
  ```ts
  isVisible(cat: CategoryDef, setting: SettingDef, values: CategorySettings): boolean
  effectiveSettings(cat: CategoryDef, values: CategorySettings): CategorySettings   // drops hidden + empty ('' / [])
  managedSettings(cat: CategoryDef, values: CategorySettings): { setting: SettingDef; value: Value }[]  // schema order
  buildPolicy(draft: { name: string; description: string; chosen: CategoryId[]; values: Partial<Record<CategoryId, CategorySettings>>; groupIds: string[] }, order: number, catalog: CategoryDef[]): Omit<WindowsPolicy,'id'|'audit'>
  policyStatus(p: WindowsPolicy): PolicyStatus                     // !enabled → 'off'; no groups → 'notAssigned'; else 'active'
  overriddenBy(p: WindowsPolicy, all: WindowsPolicy[]): { policyId: string; categoryId: CategoryId }[]   // enabled policies with lower `order` (= higher rank) sharing a group and a category
  isNameTaken(name: string, all: WindowsPolicy[], selfId?: string): boolean
  parseNumberInput(raw: string, min?: number, max?: number): { value?: number; error?: string }
  movePolicy(all: WindowsPolicy[], id: string, dir: 'up' | 'down'): WindowsPolicy[]   // renumbers order 1..n
  kioskAppProblem(p: Pick<WindowsPolicy,'categories'>): string | null
  formatValue(setting: SettingDef, value: Value): string              // option label, or "30 days", "On"/"Off", a joined list
  ```
  Order 1 = highest rank.

- [ ] **Step 1:** Run `npm i -D vitest`, add the script and the vite `test` block. Run `npm test`. Expected: "No test files found", exit 1. That confirms the runner works.
- [ ] **Step 2: Write the failing tests** in `src/lib/windowsPolicy.test.ts`, using a two-section fixture category built inline (a select `source` with options `wu`/`wsus`, `url` text `showWhen {setting:'source', in:['wsus']}`, a number `days` `min 0`). Test names and assertions:
  - `effectiveSettings drops values whose showWhen is false`: `{source:'wu', url:'http://x'}` → `{source:'wu'}`; `{source:'wsus', url:'http://x'}` keeps both.
  - `effectiveSettings drops empty strings and empty arrays`.
  - `managedSettings returns schema order, not insertion order`.
  - `buildPolicy omits categories not chosen`: values for `osUpdates` and `kiosk`, `chosen: ['kiosk']` → `Object.keys(result.categories)` equals `['kiosk']`.
  - `policyStatus`: `enabled:false, groupIds:[]` → `'off'`; `enabled:true, groupIds:[]` → `'notAssigned'`; `enabled:true, groupIds:['g']` → `'active'`.
  - `overriddenBy`: A (order 1, group g, osUpdates), B (order 2, group g, osUpdates + kiosk) → `overriddenBy(B)` equals `[{policyId:A.id, categoryId:'osUpdates'}]`; `overriddenBy(A)` equals `[]`; A disabled → `[]`; A on group h → `[]`.
  - `isNameTaken is case- and whitespace-insensitive and ignores the policy itself`: existing "Kiosk" → `'  kiosk '` true; with `selfId` = that policy → false.
  - `parseNumberInput`: `''` → `{}`; `'12'` → `{value:12}`; `'-1'` (min 0) → error `'Must be 0 or more'`; `'abc'` → error `'Enter a number'`; `'500'` (max 365) → error `'Must be 365 or less'`.
  - `movePolicy`: three policies, move the 3rd up → orders `[1,2,3]` with ids `[a,c,b]`; moving the first up is a no-op.
  - `kioskAppProblem`: kiosk `appType:'singleApp', app:'teams'` with appCatalog `apps:['teams']` → `null`; with `apps:[]` or no appCatalog → `"Kiosk app is not in this policy's App Catalog"`; `appType:'browser'` → `null`.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement the types in `windowsPolicySchema.ts` and the functions in `windowsPolicy.ts`. `kioskAppProblem` reads the fixed ids `kiosk.appType`, `kiosk.app` and `appCatalog.apps`; Task 2's schema must use those ids.
- [ ] **Step 5:** Run `npm test`. Expected: all pass. Run `npm run build`. Expected: exit 0.
- [ ] **Step 6: Commit** `feat: Windows policy schema types and logic (+ spec, plan, vitest)`.

### Task 2: The full settings schema

**Files:**
- Modify: `src/data/windowsPolicySchema.ts` (fill `CATEGORIES`)
- Create: `src/data/windowsLiveInventory.ts`, `src/data/windowsPolicySchema.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `isVisible`.
- Produces: `CATEGORIES` with the ids listed in Task 1. Fixed setting ids other tasks rely on: `kiosk.appType` (`'browser'|'singleApp'`), `kiosk.app`, `appCatalog.apps` (`kind:'appList'`, value `string[]` of app ids), `certificates.pfx` (`kind:'certList'`). `export const LIVE_SETTINGS: string[]`.

- [ ] **Step 1:** Write `windowsLiveInventory.ts`: one string per **bold** setting name in spec Appendix A, prefixed with its live tab, e.g. `'OS Patch / General / Update service URL'`. Rows the appendix lists as "three settings" or "five settings" become one string each, e.g. `'OS Patch / Scheduler / Scheduled install first week'`.
- [ ] **Step 2: Write the failing tests** in `windowsPolicySchema.test.ts`:
  - `every live setting is covered`: for each `LIVE_SETTINGS` entry, some `SettingDef.liveSource` includes it. The failure message lists the missing ones.
  - `no liveSource points at a label that isn't in the inventory` (catches typos).
  - `setting ids are unique within a category`.
  - `every showWhen refers to a setting earlier in the same category`.
  - `no section has more than 12 non-advanced settings` (count every non-advanced setting, conditional ones included = worst case).
  - `categories are in spec order with spec labels` (the labels in Global Constraints).
  - `only Windows 11 account settings carry minOs 11`: the set of `minOs: 11` settings is exactly the "Local accounts" section of `passwords`.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL.
- [ ] **Step 4:** Fill `CATEGORIES` section by section, following spec §Settings model exactly: section order, the merges (e.g. Which weeks = one `multiselect`; Update source = one `select` + WSUS-only URL and per-type overrides in Advanced; BitLocker startup = one `select` with `custom` revealing the per-mode selects; Defender traffic inspection = one `multiselect` shown when network protection is `audit`/`block`; Passwords = Device sign-in / Local accounts (`minOs: 11`) / Lock screen as separate sections). Use the options and starting values from Appendix A. Mark the spec's Advanced items `advanced: true`. Use `warning` for: Disable WUfB safeguards, Reversible encryption, Disable safeguards. Use the helper text pinned in §Passwords for max failed attempts. ⚠ items in the appendix: use the CSP option set and note `// ⚠ verify against live` beside them.
- [ ] **Step 5:** Run `npm test`. Expected: all pass. Run `npm run build`: exit 0.
- [ ] **Step 6: Commit** `feat: Windows policy settings schema covering every live setting`.

### Task 3: Seeds, store, routes and the list page

**Files:**
- Create: `src/data/windowsPolicies.ts`, `src/store/WindowsPolicyContext.tsx`, `src/components/windowsPolicy/PolicyStatusBadge.tsx`, `src/pages/windowsPolicy/WindowsPoliciesList.tsx`
- Modify: `src/App.tsx` (wrap with `WindowsPolicyProvider`; the three routes, with `/new` and `/:policyId` pointing at a temporary `Placeholder` until Tasks 4–6), `src/components/layout/Sidebar.tsx:71` (Policies → `${MDM_BASE}/windows/policies`)
- Delete: `src/pages/applicationManagement/ApplicationPolicies.tsx` and its route/import in `App.tsx`

**Interfaces:**
- Consumes: Task 1 logic, Task 2 `CATEGORIES`, `deviceGroups` from `@/data/directory`.
- Produces: `useWindowsPolicies(): { policies: WindowsPolicy[] /* sorted by order */; addPolicy(p: Omit<WindowsPolicy,'id'|'audit'>): WindowsPolicy; updateCategory(id: string, cat: CategoryId, values: CategorySettings | null /* null = remove */): void; updatePolicy(id: string, patch: Partial<Pick<WindowsPolicy,'name'|'description'|'enabled'|'groupIds'>>): void; move(id: string, dir: 'up'|'down'): void; duplicate(id: string): WindowsPolicy; remove(id: string): void }`. Every mutation stamps `audit = { at: nowIso(), by: 'gautam' }`. `<PolicyStatusBadge status={PolicyStatus} />`.

- [ ] **Step 1:** Seeds per spec §Data: "Kiosk" (order 1, kiosk `appType:'browser'`, a sample default URL, group `dg-kiosks`), "Baseline security" (order 2: BitLocker enforce on + XTS-AES 256, Defender real-time on, Passwords device min length 8; groups `dg-remote`, `dg-leaders`), "Update rings – Pilot" (order 3, a few OS Updates settings, `groupIds: []`). Every seeded key must exist in the schema. Add test `seed policies only use schema setting ids` to `windowsPolicySchema.test.ts`, then run `npm test`: PASS.
- [ ] **Step 2:** Build the store (pattern: `ApplicationManagementContext`) and the badge (`active` → "Active", `off` → "Off", `notAssigned` → "Not assigned", each `StatusDot` + label).
- [ ] **Step 3:** Build the list page per spec §List page:
  - `PageHeader`: title "Windows Management Policies", description "What Windows devices enrolled in MDM are allowed to do. When two policies set the same thing on a device, the higher one in the list wins.", action "Create policy" → `/new`.
  - Search by name. Columns: Priority (number + up/down icon buttons with `aria-label` "Move up"/"Move down", disabled at the ends), Name (link), Manages (first 2 category labels as chips + "+n"), Assigned groups (first name + "+n", or "—"), Devices (sum of group member counts, `tabular-nums`), Status (badge + `Switch` toggling `enabled`), Actions (centered menu: Open, Duplicate, Delete → confirm dialog "Delete <name>? Devices keep their current settings until another policy changes them.").
  - Empty search result: `EmptyState` "No policies match '<q>'".
  - Drag reordering is left out (*plan call*: the arrow buttons give the same result accessibly; drag can come later).
- [ ] **Step 4: Verify** with `preview_start {name:'dev'}` at `/mdm/windows/policies`: 3 rows in order; Move down on Kiosk swaps it with Baseline; toggling Pilot's switch shows "Off"; the sidebar Policies link lands here; no console errors. Run `npm run build` and `npm run lint`: clean. Screenshot.
- [ ] **Step 5: Commit** `feat: Windows policies list, store and routes; remove copied wizard`.

### Task 4: Setting controls and the category editor

**Files:**
- Create: `src/components/windowsPolicy/SettingRow.tsx`, `src/components/windowsPolicy/CategoryEditor.tsx`, `src/components/windowsPolicy/ManagedSummary.tsx`

**Interfaces:**
- Consumes: Task 1 (`isVisible`, `parseNumberInput`, `formatValue`, `managedSettings`), Task 2 schema.
- Produces:
  - `<SettingRow setting={SettingDef} value={Value | undefined} onChange={(v: Value | undefined) => void} error?={string} context?={{ catalogApps: string[] }} />`. `undefined` = Not configured. It shows a "Configured" tag and a "Clear" text button when the value is defined. `toggle` renders the two option buttons as a segmented control (neither selected while Not configured). `minOs` shows a "Windows 11" tag. `warning` renders below the control once a value is set.
  - `<CategoryEditor category={CategoryDef} values={CategorySettings} onChange={(next: CategorySettings) => void} errors={Record<string,string>} context?={...} />`: section cards stacked on one page, with a sticky section index on the left (anchor links). Advanced settings sit in a collapsed "Advanced (n)" disclosure per section. Hidden settings aren't rendered, and their values are kept in `values` (Review Focus 1).
  - `validateCategory(cat: CategoryDef, values: CategorySettings): Record<string,string>`, exported from `CategoryEditor.tsx`. Covers required visible settings ("Required") and number errors from `parseNumberInput`.
  - `<ManagedSummary category={CategoryDef} values={CategorySettings} />`: rows of label → `formatValue`, grouped by section. Empty: "Nothing configured yet".
- [ ] **Step 1:** Add test `validateCategory flags a required visible setting and ignores a required hidden one` to `windowsPolicy.test.ts` (use a fixture category). Run: FAIL.
- [ ] **Step 2:** Implement the three components and `validateCategory`. Run `npm test`: PASS.
- [ ] **Step 3: Verify** by temporarily rendering `<CategoryEditor category={categoryById('osUpdates')} …>` on the `/new` placeholder route. Check that choosing WSUS reveals the URL; that switching back hides it, and switching again restores the typed URL; that Advanced is collapsed; that "-3" in a days field shows "Must be 0 or more". Then remove the temporary render. Screenshot.
- [ ] **Step 4: Commit** `feat: schema-driven setting controls and category editor`.

### Task 5: The create flow

**Files:**
- Create: `src/pages/windowsPolicy/WindowsPolicyWizard.tsx`
- Modify: `src/App.tsx` (route `/new` → wizard)

**Interfaces:**
- Consumes: store `addPolicy`, `policies`; Task 1 `buildPolicy`, `isNameTaken`, `kioskAppProblem`; Task 4 components and `validateCategory`.
- Produces: none (leaf page).

- [ ] **Step 1:** Draft state `{ name, description, chosen: CategoryId[], values, groupIds }` plus `step` and `subStep` (index into `chosen` while on ③). Stepper steps: Basics / What to manage / Configure / Assign / Review & save. While on ③, a secondary row of chips under the stepper lists the chosen categories with done/active states (*plan call*, from the spec's builder-choice item).
- [ ] **Step 2:** Build the steps per spec §The flow:
  - ① Basics: Name is required; `isNameTaken` → "A policy with this name already exists".
  - ② What to manage: 8 selectable cards in a 4-column grid. Each shows icon, label, description and "n settings". At least one is required, else "Choose at least one thing to manage". Unticking keeps the draft values (Review Focus 2).
  - ③ Configure: `CategoryEditor` per chosen category. Next is blocked while `validateCategory` returns errors. Kiosk gets `context.catalogApps` from the draft's `appCatalog.apps`; if App Catalog isn't chosen, the app picker shows "Add App Catalog to choose an app", which ticks it.
  - ④ Assign: a searchable table (Name, Type, Devices = `members.length`) with checkboxes and a "Selected (n)" list beside it. Choosing none shows the inline note "Not assigned: this policy won't reach any device until you add a group".
  - ⑤ Review & save: Basics block; per chosen category a `ManagedSummary` with "Edit" (jumps to that sub-step); a groups block; warnings for `kioskAppProblem` and for no groups. Save → `addPolicy(buildPolicy(draft, policies.length + 1, CATEGORIES))`, then navigate to the detail page with state `{ justSaved: true }`.
  - Footer: Cancel (step 0) / Back, and Next / Save policy.
  - `useBlocker` while the draft is dirty and not yet saved, with `<DiscardDraftDialog blocker={blocker} what="policy" />`.
- [ ] **Step 3: Verify** in the preview. Create "Test policy": tick OS Updates + Kiosk; on Kiosk choose single app, see the App Catalog prompt, accept, add Teams, pick it; set WSUS + URL, then switch back to Windows Update; choose no groups. Review should list Kiosk + App Catalog + OS Updates managed rows without the URL, and show the Not assigned warning. Saving lands on the detail placeholder, and the list shows the policy at priority 4 as "Not assigned". Also check: a duplicate name "kiosk" is blocked; the browser Back button mid-flow shows the discard dialog. Screenshot of ② and ⑤.
- [ ] **Step 4: Commit** `feat: five-step Windows policy create flow`.

### Task 6: Policy detail page

**Files:**
- Create: `src/pages/windowsPolicy/WindowsPolicyDetail.tsx`
- Modify: `src/App.tsx` (route `/:policyId` → detail; remove `Placeholder` use)

**Interfaces:**
- Consumes: store (`updateCategory`, `updatePolicy`, `duplicate`, `remove`, `policies`); Task 1 `policyStatus`, `overriddenBy`, `kioskAppProblem`; Task 4 components.
- Produces: none.

- [ ] **Step 1:** Build per spec §Policy detail page:
  - Header: name, `PolicyStatusBadge`, "Priority n of N", group chips with an "Edit groups" control (same table as ④, in place), actions menu (Turn off/on, Duplicate, Delete with the Task 3 dialog).
  - `AuditStamp` under the header, from `policy.audit`; it is highlighted when `justSaved`.
  - Body: one card per configured category, in schema order. A card shows `ManagedSummary`, any `overriddenBy` notes ("Overridden by <name> for this category", linking to that policy) and, on the Kiosk card, the `kioskAppProblem` warning.
  - Edit swaps the card to a `CategoryEditor` with Save/Cancel. One card in edit mode at a time; Edit on others is disabled while one is open. Cancel with changes → `DiscardChangesDialog`. Leaving the route with an open dirty card → `useBlocker` + `DiscardDraftDialog`.
  - "Remove category" in the card menu → confirm "Remove <label> from this policy? Its settings are deleted." → `updateCategory(id, cat, null)`.
  - "Add category" button → menu of unconfigured categories → appends the card already in edit mode. Cancelling a new, unsaved card removes it.
  - Unknown id → `EmptyState` "This policy doesn't exist" with a link back to the list.
- [ ] **Step 2: Verify** in the preview. On "Baseline security": edit BitLocker, change the method, save, and the audit stamp updates. Add Certificates, then Cancel: the card disappears. Remove Defender after confirming. On "Update rings – Pilot", assign `dg-remote` (shared with Baseline). Pilot doesn't configure Baseline's categories, so no override note shows. Then add BitLocker to Pilot: an override note naming Baseline appears. Screenshot.
- [ ] **Step 3:** Run `npm test`, `npm run build` and `npm run lint`: all clean.
- [ ] **Step 4: Commit** `feat: Windows policy detail page with edit-in-place categories`.

### Task 7: Consistency pass

**Files:** any of the above.

- [ ] **Step 1:** Run the `ui-consistency:verifying` skill over the three new pages, against DESIGN.md and CLAUDE.md: table alignment, dot + label status, `AuditStamp` on every save, skeletons, no "10+" tags, copy. Fix what it finds.
- [ ] **Step 2:** Walk spec §Goals and §Anti-goals one by one in the preview and note each as met (the coverage test proves "no lost setting").
- [ ] **Step 3:** Run `npm test`, `npm run build` and `npm run lint`: clean. Commit `chore: consistency pass on Windows policies`.
