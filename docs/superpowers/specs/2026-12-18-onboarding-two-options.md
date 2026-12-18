# First-time onboarding — two options for stakeholders

Date: 2026-12-18 · Status: draft for review with Surajit
Source: meeting notes "Device onboarding and agent setup", 17 Dec 2026

## Starting point
The admin has already signed in for the first time. No sign-in or sign-up screens.
The tenant is empty: no devices, policies or data.

## What the meeting fixed (both options follow these)
- Every Windows and macOS device needs the **agent**. Without it nothing works (no USB detection, no inventory).
- Agent flow on a device: **download → install → enter token key → request sent → wait for admin approval → device appears**.
- Entering the token key sends an **onboarding request** to the admin (email + in-app notification).
- A device shows in inventory **only after approval**. Until then it has a visible status: Waiting for approval.
- iOS needs the **Apple push certificate** first; Android uses Google's methods (QR, zero-touch, package).
- Policy creation is **outside onboarding**; afterwards the admin must always know their next task.
- Onboarding is a **first worked example** (one platform end to end), not full setup. Other platforms come later.
- Build on the existing product (F0): enrollment and navigation first.

## Option A — Guided setup (tour-like)
Surajit's tentative preference.

1. **Welcome**: a short set of questions (what to protect: DLP, MDM or both; which platforms; how many devices).
2. **Guided path for the first platform**, one step per screen, each asking consent to go on
   ("Next: install the agent · Continue / I'll do this later"):
   download agent → install it (what to expect) → copy the token key → enter it on the device.
3. **Waiting for approval**: the admin sees the request arrive and approves it here.
   The wait screen gives something useful to do (see open question 4).
4. **Done state**: the device is in; a clear success moment, not a loader.
5. **First real step**: suggested first policy from a template that fits the answers, then
   "Add another platform" or "Go to dashboard". Onboarding ends here.

Strength: the admin is never lost; the first device arrives inside the flow.
Risk: the admin is held until approval; total time depends on the agent install and the wait.

## Option B — Questions, then explore
1. **Welcome**: 4–5 questions (use case, platforms, priorities). Skippable, under 5 minutes, no blocking pop-ups.
2. **Land on the Enrollment tab**: chosen platforms on top, others below. This is the setup entry point;
   the admin chooses when to do each task.
3. **Dashboard while empty**: a banner and empty states prompt enrollment; in-progress states
   (Agent downloaded, Waiting for approval) show where things stand.
4. **Data fills itself** once a device is approved. Optional "Take a tour" of the dashboard.
5. **Next task is always visible** (banner / Home "Next step") so the admin knows to go to Policies.

Strength: never holds the admin; respects experienced admins.
Risk: before the agent and device data arrive, the dashboard is empty or vague.

## Shared pieces (built once, used by both)
- Welcome questions, answers stored for the session.
- Agent install flow per platform (Windows, macOS full; iOS and Android show their prerequisite).
- Token key display with copy (assumes it can be shown in the UI; marked as an open question).
- Onboarding request → notification → approve or reject, with the device status timeline.
- Done state and "what's next".
- Prototype controls: **Onboarding: A / B** switch and **Restart as first-time admin**;
  a **Simulate the device** button stands in for the real install on the device.

## Open questions carried from the meeting (design assumes an answer, flagged in the UI)
1. Token key: why, how it is made, whether it may be shown in onboarding. Assumed: shown with copy.
2. Is a device created at first selection or only after approval? Assumed: request exists, device only after approval.
3. DLP on Android, iOS and Linux? Assumed: DLP on Windows and macOS only; others MDM only.
4. During the approval wait, where does the user go? A: stays, with optional tasks. B: anywhere, status shown.
5. Can policies target device groups before devices enroll? Assumed: yes, by template, applied on approval.
6. Expected approval wait time: unknown.

## Out of scope
DLP policy migration flow, table redesign, navigation rework beyond today's prototype.
