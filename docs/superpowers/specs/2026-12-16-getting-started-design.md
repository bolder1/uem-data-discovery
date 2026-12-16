# Getting Started page — design

Date: 2026-12-16 · Status: approved (approach A)

## Intent
Make a new admin's first session lead to a first enrolled device, as Hexnode,
Scalefusion and Jamf do (see `docs/research/uem-competitors/`), and give the
prototype a real opening screen. Replaces the inert "Getting Started" item
under Overview in the sidebar.

## Goals
- First visit asks "Which devices will you manage?" (multi-select platform tiles:
  Windows, macOS, iPhone & iPad, Android, Linux) with Continue.
- The answer becomes a checklist grouped by platform, plus a "Next" group.
- Each step shows a status: not started, needs attention (red "!"), done.
- Platform setup steps finish in a side drawer on this page (approach A).
- "Next" steps link to pages that exist: Devices, Windows Policies,
  Apple Profiles, App Library.
- Progress line ("2 of 8 done") with a bar; "Change platforms" reopens the question.
- Sidebar item becomes live and shows how many steps are left.

## Non-goals
- No real certificate upload, token exchange or backend. Drawers mock the step
  and mark it done.
- No Admin/settings pages for prerequisites (approach B, later).
- No dashboard changes.

## Anti-goals
- A checklist where most items do nothing (approach C).
- Permanent warning banners elsewhere in the app.
- Per-section hues: gray structure, brand colour only for progress and the
  primary action (see colour rule).

## Approaches considered
- **A. Drawer on the Getting Started page** — chosen. Admin never leaves the
  checklist; reuses the existing drawer/sheet components.
- B. Full settings page per prerequisite — tidier long-term, ~4 pages before
  the checklist is useful.
- C. Link only existing pages, rest "Coming soon" — fastest, mostly dead checklist.

## Steps (builder's call on exact copy)
- Apple (macOS or iPhone & iPad): Upload Apple push certificate (required for
  any Apple device); Connect Apple Business Manager (optional, zero-touch).
- Windows: Turn on Windows enrollment; Connect Microsoft Entra ID (optional, Autopilot).
- Android: Bind Android Enterprise.
- Linux: Download the Linux agent.
- Next: Enroll your first device (ready once any platform's required steps are
  done) → Devices; Create your first policy → Windows Policies or Apple Profiles;
  Add an app → App Library.

## Constraints
- Follow DESIGN.md; reuse `src/components/ui/*` and `src/components/common/*`.
- State (platforms, step status) kept in localStorage; page renders sensibly
  without it.

## Left to the builder
Exact copy, icons, drawer field contents, whether optional steps count in the
total (proposal: they count but are labelled Optional).
