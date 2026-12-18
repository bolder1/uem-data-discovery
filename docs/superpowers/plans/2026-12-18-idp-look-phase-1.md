# IDP Look — Phase 1 (Foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Look: Current / IDP" switch that restyles colour, type, radii and control sizes across the whole app, while `Current` stays pixel-identical to today.

**Architecture:** `useLook()` joins the prototype switches in `lib/designVariant.ts`; a root hook sets `data-look="idp"` on `<html>` (only with the Proposed nav). Every hardcoded Tailwind palette class and arbitrary size is renamed to a semantic token whose `:root` value is *the exact value it replaces*; a `[data-look='idp']` block in `index.css` re-points those tokens to IDP values.

**Tech Stack:** React 19, Vite 8, Tailwind v4 (`@theme inline`), shadcn/ui, vitest, oxlint. New dependency: `@fontsource/dm-sans`.

**Spec:** `docs/revamp/05-idp-look-plan.md` (§5.1 switch mechanics, §5.2 token map, §8 Phase 1).

## Global Constraints

- Branch: work on `claude/suspicious-pascal-643b74` (already fast-forwarded to the revamp branch `2e7af05`); merge into `claude/uem-product-revamp-9b8bc0` only when the owner says so. **Never push.**
- Look values `current` | `idp`; localStorage key `uem-look`; default `current`.
- The IDP look applies only when the nav is `proposed`; with the Current nav the app always shows the current look.
- Light only. Do not add `dark:` styles.
- `--accent` stays shadcn's *hover* token (IDP: neutral `#f1f3f5` / `#212529`); selection uses the new `--selected` / `--selected-border` / `--selected-foreground` (`#eff6ff` / `#bfdbfe` / `#1d4ed8`).
- Brand + gray only under IDP; extra hues are neutralised.
- Table rule (CLAUDE.md): cells and headers left-aligned, only the action column centred. The sweep must not add or remove alignment classes.
- Every new `:root` token value equals the value it replaces, copied verbatim from `node_modules/tailwindcss/theme.css` (Tailwind's oklch values). No rounding, no hex conversion.

## Review Focus

1. **Look = IDP, then nav flipped to Current** → the attribute must come off and the app look exactly current (Task 1 test `effectiveLook('idp','current') === 'current'`).
2. **Portalled UI** (dialogs, dropdowns, selects, sheets, toasts render outside the app root) → must restyle too; that is why the attribute goes on `<html>`, not a wrapper (Task 6 browser check opens one of each).
3. **Pages outside `AppShell`** (Welcome, Guided setup, Signed out) → must follow the look (Task 1 mounts the hook at the app root; Task 6 checks Welcome under Tenant = New).
4. **Readable status and rail under IDP** — warning text on its tint, dots on white, light text on the navy rail (Task 6 contrast check: text ≥ 4.5:1, dots ≥ 3:1 or carried by a label).
5. **`[data-skin='product']`** (Application Management's Product UI toggle) keeps winning inside its page under both looks (Task 6 check).

---

### Task 1: The Look switch

**Files:**
- Modify: `src/lib/designVariant.ts`
- Create: `src/lib/look.ts`, `src/lib/look.test.ts`
- Modify: `src/components/prototype/PrototypePanel.tsx`

**Interfaces:**
- Produces: `looks = ['current','idp'] as const`, `type Look`, `useLook(): [Look, (v: Look) => void]` (in `designVariant.ts`, via the existing `useStored('uem-look', looks, 'current')`).
- Produces: `effectiveLook(look: Look, nav: NavDesign): Look` and `applyLook(el: HTMLElement, look: Look): void` (in `look.ts`); `useApplyLook(): void` (in `look.ts`) — reads `useLook` + `useNavDesign`, calls `applyLook(document.documentElement, effectiveLook(...))` in an effect.

- [ ] **Step 1: Write failing tests** in `src/lib/look.test.ts`:
  - `effectiveLook('idp','proposed') === 'idp'`; `effectiveLook('idp','current') === 'current'`; `effectiveLook('current','proposed') === 'current'`.
  - `applyLook(el,'idp')` → `el.dataset.look === 'idp'`; then `applyLook(el,'current')` → `el.hasAttribute('data-look') === false`.
- [ ] **Step 2:** `npm test -- look` → FAIL (module not found).
- [ ] **Step 3:** Implement the three functions and `useLook`. `applyLook('current')` *removes* the attribute (so `:root` alone defines Current).
- [ ] **Step 4:** `npm test -- look` → PASS.
- [ ] **Step 5:** Call `useApplyLook()` once in `PrototypeLayer` (mounted at the app root, so it covers pages outside `AppShell`). Add `<Segmented label="Look" …options Current / IDP>` directly under "Navigation" in the panel, rendered only when `nav === 'proposed'`.
- [ ] **Step 6:** `npx tsc -p tsconfig.app.json --noEmit` and `npm run lint` → clean.
- [ ] **Step 7: Commit** `git commit -m "Look switch: Current / IDP, applied to <html> with the Proposed nav"`.

### Task 2: Baseline snapshot of Current (before any CSS changes)

**Files:** none in the repo. Output: `<scratchpad>/look-baseline/<page>.json`.

- [ ] **Step 1:** Ensure deps resolve (`npm ls react` succeeds; if not, `npm ci`). Start the dev server via `preview_start` (add a `.claude/launch.json` entry `npm run dev`, port 5173, if missing).
- [ ] **Step 2:** For each page — Home, All policies, Incidents inbox, Devices list, Device detail, Create policy, Enrollment, Patches, Data discovery dashboard, Report view, Audit log, Welcome (Tenant = New) — with Nav = Proposed, Look = Current, run one `javascript_tool` snippet that walks every element under `document.body` and records, keyed by a DOM path, `color, backgroundColor, borderTopColor, fontSize, fontFamily, height, borderTopLeftRadius`. Save each page's JSON. One page load at a time (hidden-pane rule).
- [ ] **Step 3:** No commit (nothing in the repo changed).

### Task 3: Token layer + IDP block + DM Sans

**Files:**
- Modify: `src/index.css`, `src/main.tsx`, `package.json` / `package-lock.json`
- Create: `src/lib/tokens.test.ts`

**Interfaces:**
- Produces Tailwind utilities used by Tasks 4–5: colour ramps `{success,warning,danger,gray,brand}-{50,100,200,300,400,500,600,700,800,900}` (only shades that appear in the sweep inventory are required), `severity-high`, `selected`, `selected-border`, `selected-foreground`, `surface-inset`, `brand-hover`, `brand-active`; font sizes `text-2xs`, `text-3xs`; spacing `ctl-sm`, `ctl`, `ctl-lg`, `row`, `head`.

- [ ] **Step 1: Write failing test** `src/lib/tokens.test.ts` (reads `src/index.css` as text with `fs`):
  - every custom property declared inside `[data-look='idp'] { … }` is also declared in `:root { … }` (typo guard);
  - `:root` declares `--look-font` and `@theme inline` has `--font-sans: var(--look-font)`;
  - the `[data-look='idp']` block sets `--radius: 8px`.
- [ ] **Step 2:** `npm test -- tokens` → FAIL.
- [ ] **Step 3: `:root` additions (Current values = today's exact values):**
  - Ramps: `--success-N` = Tailwind `emerald-N`; `--warning-N` = `amber-N`; `--danger-N` = `red-N`; `--gray-N` = `slate-N`; `--brand-N` = `blue-N`; `--severity-high` = `orange-500`. Values copied verbatim from `node_modules/tailwindcss/theme.css`.
  - `--selected`/`--selected-border`/`--selected-foreground` = today's `--accent` / `--border` / `--accent-foreground` values; `--surface-inset` = today's `--secondary`; `--brand-hover` = blue-700, `--brand-active` = blue-800.
  - `--look-font: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif`.
  - `--fs-2xs: 11px; --fs-3xs: 10px; --ctl-sm: 2rem; --ctl: 2.25rem; --ctl-lg: 2.5rem; --row-h: 3rem; --head-h: 2.5rem`.
- [ ] **Step 4: `@theme inline` mappings:** `--color-<ramp>-N: var(--<ramp>-N)` for each ramp shade; `--color-severity-high`, `--color-selected*`, `--color-surface-inset`, `--color-brand-hover`, `--color-brand-active`; `--text-2xs: var(--fs-2xs)` and `--text-3xs: var(--fs-3xs)` **with no `--line-height` companion** (arbitrary `text-[11px]` sets font-size only; a named size must not add line-height); `--spacing-ctl-sm/ctl/ctl-lg: var(--ctl-…)`, `--spacing-row: var(--row-h)`, `--spacing-head: var(--head-h)`; change `--font-sans` to `var(--look-font)`.
- [ ] **Step 5: `[data-look='idp']` block** — values from spec §5.2. Existing HSL-triplet tokens (`--primary`, `--background`, …) take HSL triplets of the IDP hex. Ramps under IDP (*builder's call, checked in Task 6*):
  - success / warning / danger: 50–100 → tint bg (`#e8f5ee` / `#fff6e0` / `#fcebec`); 200–300 → border = `color-mix(in srgb, <fg> 25%, white)`; 400–500 → dot (`#198754` / `#d39e00` / `#dc3545`); 600–900 → fg (`#146c43` / `#7a5a00` / `#b02a37`).
  - gray: 50 `#f8f9fa`, 100 `#f1f3f5`, 200 `#dee2e6`, 300 `#ced4da`, 400 `#adb5bd`, 500 `#6c757d`, 600 `#495057`, 700 `#495057`, 800 `#343a40`, 900 `#212529`.
  - brand: no override (IDP blue = Tailwind blue).
  - `--severity-high: #fd7e14` — must stay distinct from Critical (`#dc3545`) and Medium (`#d39e00`); the one non-brand hue kept, **owner to confirm in Task 6**.
  - Tiers and charts (spec §5.2): `--text-tertiary #5c636a`, `--text-placeholder #6c757d`, `--border-subtle #eef0f2`, `--border-strong #ced4da`, `--focus-halo rgba(37,99,235,.2)`; `--chart-1..5` = `#2563eb #60a5fa #93c5fd #6c757d #ced4da`. (Add `:root` twins with today's values for the new ones: tertiary = `--muted-foreground`, subtle/strong = `--border`, halo = `--ring` at 50%.)
  - Decorative hues: override Tailwind's own `--color-{violet,teal,cyan,fuchsia,rose,orange}-50` → `#f1f3f5` and `-600` → `#495057`.
  - `--radius: 8px`; `--look-font: 'DM Sans', ui-sans-serif, system-ui, sans-serif`; `--fs-2xs: 12px; --fs-3xs: 12px; --ctl-sm: 34px; --ctl: 40px; --ctl-lg: 46px; --row-h: 52px; --head-h: 44px`; motion `--dur-fast: 120ms; --dur-normal: 200ms; --ease-standard: cubic-bezier(.2,0,0,1)`.
  - Sidebar: `--sidebar` `#1e2c38`, foreground light (`rebrand.css` value; else `#e9ecef`), `--sidebar-muted` `#adb5bd`, `--sidebar-accent: 0 0% 0% / 0.4`, `--sidebar-accent-foreground` `#ffffff`, `--sidebar-border: 0 0% 100% / 0.08`. (`@theme inline` bakes `hsl(var(--x))` into the utilities, so a runtime override must go through the triplet variable — alpha goes inside the triplet; overriding `--color-*` would do nothing.)
- [ ] **Step 6:** `npm install @fontsource/dm-sans`; import `400/500/600/700.css` in `main.tsx` next to Inter.
- [ ] **Step 7:** `npm test -- tokens` → PASS; `npm run build` → succeeds.
- [ ] **Step 8: Commit** `"IDP look tokens: semantic ramps, selection tint, DM Sans, sizes (Current values unchanged)"`.

### Task 4: Colour sweep

**Files:** the ~78 files under `src/` with palette classes. Create: `src/lib/noPalette.test.ts`. The rewrite script lives in the scratchpad, not the repo.

- [ ] **Step 1: Write failing guard test** `noPalette.test.ts`: scan `src/**/*.{ts,tsx}`; fail on any match of `\b(?:[a-z-]+:)*(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline|decoration|shadow)-(?:emerald|amber|red|slate|blue|green|yellow|gray|zinc|neutral|stone|lime|sky|indigo|purple|pink)-\d{2,3}` and on `orange-500` outside `src/lib/icons.tsx`. Decorative families (violet/teal/cyan/fuchsia/rose and orange-50/600) are allowed.
- [ ] **Step 2:** `npm test -- noPalette` → FAIL (lists offenders).
- [ ] **Step 3:** Run the rewrite script: `emerald→success`, `amber→warning`, `red→danger`, `slate→gray`, `blue→brand`, `orange-500→severity-high` (keep the utility prefix, variant prefixes and `/opacity` suffix intact). Do not touch raw hex in TSX (LocationMap, WelcomeVisual art) — Phase 4.
- [ ] **Step 4:** `npm test` → all PASS; `tsc`, `lint` clean.
- [ ] **Step 5: Commit** `"Sweep hardcoded palette classes to semantic tokens"`.

### Task 5: Size sweep and selection tint

**Files:** files with `text-[11px]`/`text-[10px]`; `src/components/ui/{button,input,select}.tsx`; `src/components/layout/ProposedNav.tsx`, `AccountMenu.tsx`; any `accent` used as a *selected* state.

- [ ] **Step 1:** Extend `noPalette.test.ts`: fail on `text-\[1[01]px\]` anywhere in `src`.
- [ ] **Step 2:** Rewrite `text-[11px]→text-2xs`, `text-[10px]→text-3xs`. Leave 8/9/13/15/26px (art and one-offs).
- [ ] **Step 3:** In `button.tsx` sizes: `h-8→h-ctl-sm`, `h-9→h-ctl`, `h-10→h-ctl-lg`; `input.tsx` `h-9→h-ctl`; `select.tsx` trigger default/sm heights → `h-ctl` / `h-ctl-sm`. Page-level `h-9` is not swept in Phase 1.
- [ ] **Step 4:** In `ProposedNav`/`AccountMenu`, any `gray-*`/`text-foreground` used on the rail → `sidebar-*` tokens, so text follows the navy rail. Anything using `bg-accent` to mean *selected* (not hover) → `bg-selected text-selected-foreground` (grep `accent` near `active|selected|state=on|aria-current`).
- [ ] **Step 5:** `npm test`, `tsc`, `lint`, `build` → clean.
- [ ] **Step 6: Commit** `"Sizes and selection: text-2xs/3xs, control heights, rail and selected tokens"`.

### Task 6: Verify both looks

- [ ] **Step 1: Pixel-identical Current.** Re-run Task 2's snapshot on the same pages; diff against baseline. Expected: zero differences except `fontFamily` text (now `var()`-resolved but identical string). Any diff is a bug → fix the token value, not the baseline.
- [ ] **Step 2: IDP look.** Nav = Proposed, Look = IDP: screenshot each page under Tenant = Sample and Tenant = New, and Welcome under Onboarding A and B. Open one dialog, one dropdown, one select and one sheet (Review Focus 2).
- [ ] **Step 3: Contrast** (Review Focus 4): measure with `javascript_tool` the status fg on tint for success/warning/danger and the rail text on `#1e2c38`; text ≥ 4.5:1. Adjust the *builder's call* values in the IDP block if short.
- [ ] **Step 4:** Look = IDP, then flip Nav = Current → `document.documentElement.hasAttribute('data-look') === false`, Application Management's Product UI still styled (Review Focus 1, 5).
- [ ] **Step 5:** Gate: `npx tsc -p tsconfig.app.json --noEmit`, `npm run lint`, `npm test`, `npm run build` → all pass. Send the owner the screenshots. Commit any value fixes `"IDP look: tune builder's-call values after browser check"`. No push.
