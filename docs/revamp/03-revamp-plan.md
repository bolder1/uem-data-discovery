# UEM revamp — 03 · Plan (draft for review)

Built from [01 · audit](01-current-state-audit.md) and [02 · market research](02-market-research.md).
Status: **draft**. Personas and empathy maps are hypotheses until we check them with
the product team or a customer call.

## 1. The pitch in one line
Today the console is three products sharing a sidebar. The revamp makes it **one console
organised around the admin's job**: see, manage, protect, respond, report. MDM, DLP and
CASB become *types of policies and findings*, not places.

## 2. Personas (hypotheses)

| | **Ravi — IT / endpoint admin** | **Meera — security & data analyst** | **Arjun — IT/security lead (buyer)** |
|---|---|---|---|
| Daily job | Enrol devices, push policies and apps, fix broken devices, patch | Triage incidents, tune DLP rules, check where sensitive data sits, approve risky apps | Proves posture to management/auditors, owns budget |
| Lives in | Devices, Policies, Apps | Incidents, Data, Cloud apps | Home, Reports |
| Top question | "Is this device set up right, and what applies to it?" | "What leaked or nearly leaked, and who/which device did it?" | "Are we covered and compliant, in one number?" |
| Pain today | Policies in ~12 places, OS split everywhere, device page has no data | Incidents siloed per module, dashboard contradicts itself (26.2K vs 0) | No posture summary, reporting is a button |

In small and mid-size customers Ravi and Meera are **the same person**, so the nav must
work for one person doing both. Role-aware Home and nav hide what a role doesn't use.

## 3. Empathy map — Ravi (IT admin, current product)

| Says | Thinks |
|---|---|
| "Where do I block USB again — Endpoint or Unified Controls?" | "I'm not sure this policy actually reached the device." |
| "Why is Windows patching here but not Mac?" | "I don't trust the dashboard numbers." |
| **Does** | **Feels** |
| Opens 3–4 OS tabs to find one device; keeps a spreadsheet of which policy is on which group | Slowed down, exposed in audits, the product feels "half-built" in demos |

Pains: findability, no single "what applies" view, empty screens.
Gains wanted: one list of policies, device page that answers everything, a home that tells
him what to do next.

*(Meera's and Arjun's maps go in the workshop deck. Same 4 quadrants.)*

## 4. Key journeys to redesign (current → proposed)

| # | Journey | Today (steps / screens) | Proposed |
|---|---|---|---|
| J1 | **First-time setup** | Getting Started = download agent per OS. No progress, no DLP/cloud steps | Home setup checklist: directory → enrol (per OS) → first policy → first scan → connect a cloud app; progress saved |
| J2 | **Block USB storage for Finance laptops** | Know it's "DLP" → Endpoint → second rail → USB Storage → Policy tab | Policies → Create → pick "Device control: USB" from a searchable catalog → assign to group "Finance" → review |
| J3 | **"Why is this laptop non-compliant?"** | Devices → OS tab → device → 3 buttons; no compliance, no policies | Device detail: compliance state + reasons, applied policies, incidents, patches, timeline, actions in header |
| J4 | **Triage a data incident** | Dashboard says 26.2K; find it inside Endpoint/Email/Cloud separately | Incidents inbox (filter by source) → incident → jump to device/user/file → action (block, notify, exclude) |
| J5 | **Show the boss/auditor we're covered** | Reporting button | Home posture tiles + Reports (scheduled, exportable) |

Each journey gets a step-by-step flow diagram in the workshop deck (week 1).

## 5. Proposed navigation

Grouped by the admin's job. OS becomes a filter. No old product names.

| Group | Children | Takes over (today) |
|---|---|---|
| **Home** | Posture summary · Needs attention · Setup checklist · Recent activity | Dashboard, Getting Started |
| **Incidents** | All incidents (source: device compliance / data / email / cloud) · Quarantine · Event explorer | Incidents scattered in DLP pages, Email › Quarantine Emails, User Device Events |
| **Devices** | All devices (OS filter, saved views) · Groups (static + smart) · Enrolment & requests · Patches · BitLocker keys | Devices ×4 tabs, Device Groups, Onboarding Requests, Windows App/OS Patch, BitLocker Recovery Keys, Geo-tracking map |
| **People** | Users · User groups · Directory & authentication sources | User Directory › Users, User Groups, Authentication Source |
| **Apps** | App catalog (Android/Apple/Windows) · Software inventory · Allowed/blocked executables | Apple App Library, Unified › Application Mgmt, Endpoint › App Inventory, Restrict Executable |
| **Cloud apps** | Discovered apps · Connected apps · Access & data protection rules | Cloud › all four, Endpoint › Cloud Apps |
| **Data** | Overview · Findings · Explorer · ROT data · Sources · Scan jobs | Data Discovery, DSPM |
| **Policies** | **All policies** (type + OS filters) · Templates · Classifiers & data types (shared library) | Android/Apple/Windows policies, ~20 Endpoint DLP pages, Email policies, Cloud policies, Scan Policy, Geo-fencing, Content Filtering ×6 |
| **Reports** | Built-in · Scheduled · Audit log | Reporting button |
| **Settings** (bottom) | Organisation · Admins & roles · Integrations (SIEM, SMTP, storage, OAuth, MTA) · Certificates · Branding & messaging · Agent deployment | Settings rail, SIEM Management, Upstream MTA, Device Branding, Messaging, Agent Configuration |

Shell: global search (devices, users, policies, incidents, pages), notifications panel,
org switcher (if multi-tenant), help. One page template per level: **Overview → List → Detail**.

**Open question for engineering:** "All policies" can be a *view* over the existing
policy engines at first (a read-only list with type filter + deep link to today's
editors). That gives the unified feel in phase 1 without rebuilding every editor.

## 6. Visual direction
- Use the **IDP prototype's materials** (DM Sans, grey ramp, one blue for state, one primary
  button per view, borderless status pills) so UEM, IDP and IGA read as one suite.
- Use **Data Discovery's overview** as the template for every module overview.
- Colour: grey structure, brand only for emphasis (no per-module colours).

## 7. Timeline

| When | Deliverable | What we show |
|---|---|---|
| **Week 1 (by ~23 Dec)** | Draft | Audit + research summary, personas/empathy maps, 5 journeys, **new nav + shell** clickable, **Home** and **Device detail** screens |
| **Week 2–3 (by ~6 Jan)** | Final prototype | + All policies list and create flow (J2), Incidents inbox (J4), Devices list, a module overview (Cloud apps), empty states, setup checklist (J1) |
| After sign-off | Handoff | Component list, IA spec, phased rollout (nav first, then modules one at a time) |

The longer path, including AI in phases 3–4, is in [04 · roadmap](04-phased-roadmap.md).

## 8. How we'll work
- Each step ends with a review. You decide; I record the decision in this folder.
- Prototype lives in this repo (`uem-data-discovery`), behind its own route, reusing
  `src/components/ui/*` and following `DESIGN.md`.
- Every claim in the deck links back to 01 (seen on our product) or 02 (sourced).
