# Windows Management Policy — form revamp

Date: 2026-12-04 · Status: draft for approval

## Intent

Stakeholders want the whole Windows Management Policies experience revamped, starting with the
multi-step create form. The live form (endpointdefence.com → Mobile Device Management → Windows →
Policies, routes `/agentless-mdm-policy` and `/agentless-mdm-configuration`) has ~150 settings across
8 categories and 26 tabs. Their brief was to go through every option, find the dependencies and
duplicates, merge them into one, and give the form a fresh approach in our recent full-screen style.

Who it's for: the endpoint admin creating or changing what Windows devices are allowed to do.
For them, success is that a policy is quick to build and easy to read back afterwards.

## Goals

- One full-page flow for creating a policy, using our stepper pattern (DESIGN.md: "one screen per decision").
- Only the categories the admin picked are configured. Inside each one, dependent settings show only
  when they apply.
- Every duplicate and dependency in the audit table below is resolved.
- A Review step that shows what the policy changes, not every field.
- A policy detail page where each category reads as a summary and is edited in place. Editing later
  never means walking through the steps again.
- A list page that shows what each policy does at a glance.

## Non-goals

- The other three live screens (App Patch, OS Patch status, Devices) are later briefs.
- Merging this form with the agent-based DLP pages (Camera, USB, Wi-Fi, Bluetooth, Password). They
  overlap, but merging them is a product decision. We note it and don't act on it.
- A backend. Data lives in an in-session store, like the other modules.
- Android/Apple policies.

## Anti-goals (a failure even if it works)

- Losing a setting the live form has. Every live setting must still be reachable, unless the table
  below says it is merged.
- A wall of fields. If a chosen category shows more than about 12 controls at once before you open
  any "Advanced" group, it has failed.
- Hiding state. The admin must always see which categories are on, and on Review, what changed.

## Constraints

- Follow DESIGN.md and CLAUDE.md. Tables keep content left-aligned and only the action column
  centered. Status is dot + label. Every save shows `AuditStamp`. Use skeletons, not spinners.
  No modals for multi-step work.
- Reuse `src/components/ui/*` and `src/components/common/*`, including `Stepper`, `PageHeader`,
  `DiscardDraftDialog` + `useBlocker`, `EmptyState` and `AuditStamp`.
- Windows version support: the live form marks every row "10+". We show a version note only on
  rows that need Windows 11 (the Account Password / Lockout settings, marked "11+").

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A — picked** | Full-page stepper, like the Data Discovery Configure wizard: Basics → Choose what to manage → Configure → Assign → Review | Clear path and a real review moment. Editing is handled by a detail page with sections you edit in place |
| B | Draft + checklist, like the Apple App Library setup: name the policy, then a checklist where each category opens in a side panel | No fixed order, and creating and editing share one screen. But it bends the no-drawers-for-multi-step rule and has no single review moment |
| C (dropped) | One long page with a section nav | Fastest to build, but it is the "wall of fields" anti-goal |

The user picked A, because the stakeholders asked for a full-screen revamp.

## The flow

```
Policies list ──Create policy──▶ ① Basics ─▶ ② What to manage ─▶ ③ Configure ─▶ ④ Assign ─▶ ⑤ Review & save
      ▲                                                            (one sub-step                       │
      └──────────── row click ◀── Policy detail (edit in place) ◀── per chosen category) ◀─────────────┘
```

### ① Basics
Name (required, unique), Description (optional). Priority leaves the form: a new policy goes to the
bottom of the list, and order is changed only on the list page.

**What priority means** (from the live product's "Priority (Rank)"): when two policies reach the
same device and set the same setting, the higher-ranked policy wins. The list header carries a
one-line explanation. The detail page shows "Rank 2 of 3", and if another policy that shares one
of its groups also configures one of the same categories, it shows "Overridden by <policy> for
<category>".

### Configured vs not configured
Every setting starts as **Not configured**: the policy doesn't touch it, and the device keeps
whatever it has. Once the admin picks a value, the setting is **managed**, even if that value
matches the Windows default. Review, the detail summaries and the list's "Manages" column count
managed settings. Each managed row has a "Clear" action that returns it to Not configured. The
same model applies to the dependent controls: a hidden control is never sent.

### ② What to manage
The 8 categories as selectable cards in a grid: App Catalog, Kiosk, Device Restrictions (renamed
from "Device Functionalities"), OS Updates, BitLocker, Defender, Passwords & Lock Screen,
Certificates. Each card shows a one-line description and the number of settings inside. At least one
must be chosen. This replaces the per-category on/off switches.

### ③ Configure
One sub-step per chosen category, shown as nested items under ③ in the stepper (or as a secondary
step row; builder's call, see below). Each category page is made of sections in the order below,
shown as stacked cards on one scrolling page with an in-page section index. Rarely used settings go
in a collapsed "Advanced" group inside their section. The ~12-control limit applies **per section**,
counting controls visible before Advanced is opened. Managed settings carry a "Configured"
marker and a "Clear" action (see Configured vs not configured).

### ④ Assign
Device groups: a searchable table (Name, Devices = count, not one device name), checkbox selection,
and a selected list beside it. Choosing no groups is allowed, but the policy is then saved as
**Not assigned** and Review warns about it.

### ⑤ Review & save
Summary per category, listing only the managed settings, plus the assigned groups. Each block has an "Edit" link that jumps back to that step. Save leads to the policy detail
page with an `AuditStamp`.

### Policy detail page
Header: name, status (dot + label: Active / Off / Not assigned), assigned groups, actions menu
(Turn off, Duplicate, Delete). Body: one card per category with a summary of what it changes and an
Edit button that switches that card to edit mode in place (the PolicyDetail edit-mode pattern).
Plus Add category / Remove category.

- **Saving:** each card saves on its own (Save / Cancel in the card), and each save writes its own
  `AuditStamp`. Only one card can be in edit mode at a time. Leaving the page with an unsaved card
  triggers `DiscardDraftDialog`.
- **Remove category:** a confirmation dialog, after which its settings are deleted. Adding it back
  starts from Not configured.
- **Add category:** pick from the categories not yet in the policy. The new card opens straight
  into edit mode.

### List page
Columns: Order (drag handle plus number; Move Up/Down stays available as keyboard-accessible
buttons), Name, Manages (category chips, e.g. "OS Updates · BitLocker +2"), Assigned groups (count
plus first name), Devices (count), Status (dot + label, with an on/off toggle), Actions (menu,
centered). Search by name.

## Settings model — merges and dependencies

"Shows when" means a dependency: the control is hidden, not disabled, until the condition holds.
The complete list of live settings, which is the source for `windowsPolicySchema.ts` and the
checklist for the "no lost setting" anti-goal, is in **Appendix A**.

### App Catalog
- Store apps and MSI become **one list** with a source badge (Store / MSI), plus an "Add app" picker
  with two tabs. Store search keeps the region selector.

### Kiosk
- User logon names → Application type (Kiosk Browser / Single app from catalog).
- **Shows when Kiosk Browser:** Default URL (required), Blocked URLs, Navigation buttons.
- **Shows when Single app:** an app picker limited to apps already in this policy's App Catalog. If
  App Catalog isn't chosen, the picker offers to add it. *(This dependency is new; the live form
  doesn't link the two.)*

### Device Restrictions (was Device Functionalities)
- Camera, Removable storage write, Wi-Fi, Wi-Fi hotspot, Bluetooth discoverability, each as one
  Allow/Block control.
- Footnote: a note that agent-based controls for the same hardware live under DLP (a non-goal to merge).

### OS Updates (was OS Patch Management, 4 tabs → 4 sections)
1. **How updates install:** Auto-update behaviour; Exclude driver updates; Branch readiness;
   Target product version + Target release version (paired, both optional).
2. **Update source:** one choice, Windows Update or WSUS. **Shows when WSUS:** Update service
   URL, plus per-type overrides (Quality / Feature / Driver) in Advanced. The driver override is
   hidden when drivers are excluded. "Allow Update Service" is absorbed into this choice.
3. **Schedule:** Install time; Install day; **Which weeks** as one multi-select (Every / 1st / 2nd /
   3rd / 4th), replacing 5 toggles; Active hours start/end + max range; Defer quality / feature
   periods; Pause quality / feature.
4. **Deadlines & restarts:** Deadlines (quality, feature) + grace periods (quality, feature); Auto
   reboot before the grace period ends (quality, feature); restart notification schedule; engaged
   restart snooze. These are merged from Scheduler + Restart & Notification + Failure Handling.
- Advanced: Detection frequency, Hide Windows Update UI, Block pausing, Disable WUfB safeguards
  (with a warning).

### BitLocker (4 tabs → General + one section per drive)
- **General:** Enforce device encryption (master switch); Allow warning for other disk encryption;
  Allow standard user encryption; Organization identifiers.
- **Operating system drive:** Encryption method (moved here from General), Scope; **Startup
  authentication** as one choice (TPM only / TPM + PIN / TPM + USB key / TPM + PIN + USB key /
  **Custom**), replacing the 5 dropdowns for the common case. **Shows when Custom:** the original
  per-mode controls (each Allowed / Required / Denied, plus "Allow without a compatible TPM"), so
  mixed combinations stay possible and nothing from the live form is lost. Then Recovery.
- **Fixed drives:** Enforce; Method; Scope; Recovery, with "Same as operating system drive" checked
  by default.
- **Removable drives:** Require encryption; Method; Allow users to apply / suspend; Write access to
  drives from other organizations; Encryption type.
- **Recovery block (shared shape):** DRA, 48-digit password, 256-bit key, Show recovery options in
  setup, Back up to AD / Entra ID → **shows when on:** What to store, Block until backup succeeds.
- The drive sections are always visible. When Enforce device encryption is off, a neutral note
  above them reads "These settings apply when a drive is encrypted". Nothing is hidden, because
  the policy can still govern drives that users encrypt themselves (Allow standard user encryption).

### Defender (6 tabs → 5 sections)
1. **Real-time protection:** real-time scanning, behaviour monitoring, downloads & attachments,
   scripts, scan direction.
2. **Scheduled scans:** Scan type, day, start time (one schedule; "Daily quick scan time" **shows
   when** the scan type is Full); catch-up options; force scan after N inactive days; randomize start
   + window.
3. **Threats & exclusions:** default action by severity; ASR rules + exclusions; PUA; quarantine
   retention; ransomware (controlled folders, allowed apps, protected folders, remote encryption);
   brute-force; exclusions (folders, file types, apps) + who can edit exclusions.
4. **Cloud & network:** cloud protection + level, sample sharing, cloud wait time; Network protection
   mode (Off / Audit / Block). **Shows when Audit or Block:** platform support toggles, threat
   reputation, traffic inspection (HTTP, HTTPS, DNS UDP/TCP, SMTP, SSH, RDP, FTP, UDP, incoming)
   as one checklist, and network performance.
5. **Updates & signatures:** update channels (engine, platform, intelligence), gradual rollout,
   metered connections, check interval, fallback order, offline shares, VDI location, and **Update
   signatures before scanning** (moved here from Scheduled scans).
- Advanced (inside the sections): CPU profile, compressed-file depth and size, shared/USB drive
  scanning, Show Windows Security app, file fingerprints.

### Passwords & Lock Screen (4 tabs → 3 sections)
1. **Device sign-in (PIN/password):** require a device password, password type, min length,
   complexity, simple passwords allowed, expiry, history, auto-lock after inactivity, max failed
   attempts. The attempts row gets helper text: "Too many failures locks the device and asks for
   the BitLocker recovery key".
2. **Local accounts (Windows 11):** min length, complexity, history, max age, min age, relax the
   length limit, audit length compliance, reversible encryption (with a warning). Then **Lockout**:
   threshold, duration, reset counter after, administrator lockout.
3. **Lock screen:** provider, slideshow.

These are separate sections, not an either/or toggle: one policy can manage both, because Windows
enforces them independently. The merge here is in layout: the two sets of rules sit side by side
with matching row order, so they can be compared at a glance. The device "max failed attempts"
and the account "lockout threshold" stay as two settings, because they do different things.

### Certificates
- Managed PFX certificates: a list plus "Add certificate".

## Data

A new `WindowsPolicyContext` store (pattern: `ApplicationManagementContext`), seeded with three
policies so the list shows variety: "Kiosk" (Kiosk browser on a sample URL, assigned to Default
Device Group, matching the live tenant's name and group), "Baseline security" (BitLocker + Defender
+ Passwords) and "Update rings – Pilot" (OS Updates only, not assigned). Seed values are
illustrative; the live Kiosk policy's actual values weren't read. A policy is
`{ id, name, description, order, enabled, categories: { [id]: settings }, groupIds, audit }`.
Each setting's default lives in one schema file (`src/data/windowsPolicySchema.ts`). The form, the
Review "changed" diff and the detail summaries all render from that schema, so each setting is
defined once.

## Where it lives in the prototype

- Routes: `/mdm/windows/policies` (list), `/mdm/windows/policies/new` (stepper),
  `/mdm/windows/policies/:policyId` (detail).
- The sidebar "Policies" entry under Mobile Device Management points to the new list.
  `ApplicationPolicies.tsx` (a copy of the live form) is removed.

## Calls I made (check these)

1. Priority leaves the form; ordering lives only on the list.
2. "Device Functionalities" is renamed to "Device Restrictions", and "OS Patch Management" in the
   form to "OS Updates", to tell it apart from the OS Patch status page.
3. Show-when dependencies hide controls rather than disabling them.
4. Kiosk single-app uses this policy's App Catalog (a new link).
5. Saving with no groups is allowed, as "Not assigned". Status priority: Off beats Not assigned
   beats Active.
6. The old wizard copy is deleted, not kept for comparison.
7. Settings are Not configured until set; a set value is managed even if it equals the Windows
   default (the standard MDM model).
8. BitLocker startup authentication keeps a "Custom" option so no combination is lost.
9. Device password and local account password are two sections, not a toggle. Device "max failed
   attempts" and account "lockout threshold" stay separate. *(This reverses the earlier draft's
   lockout merge: they do different things.)*
10. Category pages are one scrolling page of section cards with an index. The 12-control limit
    is per section.
11. Detail page cards save one at a time, each with its own audit entry.

## Left to the builder

- Whether ③'s sub-steps show as nested stepper items or as a secondary row.
- Exact defaults per setting (take them from the Windows CSP docs; where unknown, use "Not configured").
- The split between Advanced and main, within the ~12-controls rule.
- Copy for descriptions and helper text (UX writing rules in DESIGN.md).

## Appendix A — Live settings inventory

Captured from the live form on 2026-12-04, read-only. Format: **Setting** — control: options
(the value shown in a new policy, where one was visible). "Toggle" = two buttons, e.g. Deny | Allow.
Every row is marked 10+ in the live form unless it says 11+. Gaps are marked ⚠: open that control
in the live form before finalizing its schema entry.

### App Catalog — tabs Store apps, MSI
- **Applications** — list (empty: "No applications added yet")
- **Store apps: Search applications** — search + region select (US) + "Popular applications" with Add (Outlook for Windows, Microsoft Teams, Slack, Mozilla Firefox, Zoom Workplace)
- **MSI: Available MSI packages** — list with Add (shows name, version, URL, size)

### Kiosk
- **User logon names** — text/chips
- **Application type** — select + "Add Kiosk Browser" ⚠ other options not captured
- **Kiosk Browser: Default URL** — text, required
- **Kiosk Browser: Blocked URLs** — text/chips
- **Kiosk Browser: Navigation buttons** — toggle Deny | Allow

### Device Functionalities
- **Camera** — Deny | Allow
- **Removable storage write access** — Deny | Allow
- **Wi-Fi** — Deny | Allow
- **Wi-Fi hotspot / Internet sharing** — Deny | Allow
- **Bluetooth discoverability** — Deny | Allow

### OS Patch Management
General Settings
- **Allow auto update** — select (Auto install and notify restart)
- **Disable Windows Update UI access** — Allow | Disable access
- **Disable pause updates access** — Allow | Disable access
- **Exclude driver updates** — Include drivers | Exclude drivers
- **Update detection frequency** — number ⚠ unit not captured (hours per CSP)
- **Pause quality updates** — Not paused | Paused (35 days)
- **Pause feature updates** — Not paused | Paused (60 days)
- **Target product version** — text
- **Target release version** — text
- **Branch readiness level** — select (General Availability Channel (Stable))
- **Update service URL** — text
- **Allow update service** — Not allowed | Allowed
- **Update source for quality / feature / driver updates** — three settings, each Windows Update (Microsoft) | WSUS (Internal server)

Scheduler Settings
- **Scheduled install time** — time (03:00 AM)
- **Scheduled install day** — select (Every Day)
- **Scheduled install every / first / second / third / fourth week** — five settings, each Disabled | <week>
- **Defer quality updates period**, **Defer feature updates period** — number (days)
- **Deadline for quality updates**, **Deadline for feature updates** — number (days)
- **Deadline grace period**, **Deadline grace period for feature updates** — number (days)
- **Active hours start** (08:00 AM), **Active hours end** (05:00 PM) — time
- **Active hours max range** — number (hours)

Restart & Notification
- **Auto restart notification schedule** — select (15 minutes)
- **Engaged restart snooze schedule** — select/number

Failure Handling
- **No auto reboot until grace period (quality)**, **(feature)** — Allow auto reboot after deadline | Wait for deadline and grace period
- **Disable WUfB safeguards** — Keep safeguards enabled (recommended) | Disable safeguards (use with caution)

### BitLocker (CSP)
General
- **Encryption method by drive type** — three selects: OS drives, fixed data drives, removable data drives (each XTS-AES 128-bit)
- **Organization identification field** — Organization identifier (primary), Secondary identifiers — text
- **Allow warning for other disk encryption** — Block | Allow
- **Allow standard user encryption** — Deny | Allow

System Drives
- **Encryption scope** — select (Full Disk)
- **Recovery options** — Certificate-based DRA (Deny); 48-digit recovery password (Optional); 256-bit recovery key (Optional); Recovery options in setup wizard (Hide); Back up to AD / Entra ID (Allow); Information to store in directory (Recovery passwords only); Backup status before enabling (Block until success) — selects
- **Require startup authentication** — Configure without a compatible TPM (Deny); TPM only (Required); TPM + PIN (Denied); TPM + USB startup key (Denied); TPM + USB key + PIN (Denied) — selects
- **Enforce device encryption** — Off | On

Fixed Drives
- **Encryption scope** — select (Full Disk)
- **Recovery options** — same seven as System Drives (256-bit key defaults to Denied here)
- **Enforce fixed drives encryption** — Off | On

Removable Drives
- **Require encryption: write access to devices configured in another organization** — select (Allow)
- **Configure BDE: allow users to apply BitLocker** (Allow), **allow users to suspend and decrypt** (Allow) — selects
- **Encryption type** — select (Full Disk)

### Defender Security
Event Based Monitoring
- **Real-time file scanning**, **Watch for suspicious behavior**, **Scan downloads and email attachments**, **Scan scripts before they run** — each Deny | Allow
- **Real-time scan direction** — select (Incoming and Outgoing Files (Recommended))

Scheduled Scan Settings
- **Scan type** (Quick scan), **Scan day** (Every day) — select; **Scan start time** — time
- **Update signatures before scanning** — Deny | Allow
- **Daily quick scan time** — time
- **Retry on missed scans:** Catch up on missed quick scan, Catch up on missed full scan — checkboxes
- **Force scan after inactivity (days)** — number
- **Randomize scheduled scan start** — checkbox; **Scheduled scan window (hours)** — number

Scan Behavior and Performance
- **CPU usage profile** — select (Balanced)
- **Scan compressed files** — checkbox; **Max folder depth in compressed files**, **Max compressed file size (MB)** — number
- **Scan shared files**, **Scan shared drives during full scan**, **Scan USB and external drives during full scan** — each Deny | Allow
- **Show Windows Security app**, **Generate file fingerprints** — each Deny | Allow
- **Exclude folders**, **Exclude file types**, **Exclude applications** — chips
- **Exclusion list access control:** Only MDM write access — Deny | Allow; Read access for administrators — checkbox

Cloud & Network Protection
- **Enable cloud protection** — checkbox; **Protection level** — select (Defender Default)
- **Threat sample sharing with Microsoft** — select (Send safe samples automatically)
- **Wait time for cloud response (seconds)** — number
- **Network protection platform support:** enable on Windows Server, on older Windows versions, UDP inspection on Windows Server — each Deny | Allow
- **Network threat protection** — select (Audit mode); **Threat reputation service** — select (Standard)
- **Traffic inspection:** incoming, UDP, DNS (UDP), DNS (TCP), HTTP, HTTPS, SMTP, SSH, RDP, FTP — each Deny | Allow
- **Network performance:** optimize incoming UDP, optimize outgoing UDP — each Deny | Allow

Threat Protection
- **Default actions by threat severity** — Low (Quarantine), Medium (Quarantine), High (Remove), Severe (Remove) — selects
- **Attack surface reduction rules** — list + Add rule; **ASR exclusions** — chips
- **PUA protection** — select (Audit mode); **Quarantine retention period (days)** — number
- **Ransomware: protect sensitive folders** — select (Audit); **Allowed applications**, **Protected folders** — chips; **Protect against remote encryption** — select (Use Defender default)
- **Brute-force protection** — select (Use Defender default)

Patch & Signature Management
- **Disable gradual update rollout** — Deny | Allow
- **Engine / Platform / Security intelligence update channel** — three selects (Defender Default)
- **Allow updates over metered connections** — Deny | Allow
- **Check for security intelligence updates every (hours)** — number
- **Signature update fallback order**, **Offline update file shares**, **Shared security intelligence location (VDI)** — text

### Password Policy
Device Password Settings
- **Minimum password length** — number
- **Simple password** — Allow | Deny
- **Require alphanumeric password** — select (Password, Numeric PIN, or Alphanumeric PIN)
- **Password complexity** — select (Digits only)
- **Password expiry (days)**, **Password history**, **Auto-lock after inactivity (minutes)**, **Maximum failed sign-in attempts** — number

Account Password Settings (all 11+)
- **Minimum password length**, **Password history**, **Maximum password age (days)**, **Minimum password age (days)** — number
- **Password complexity**, **Relax minimum password length restriction**, **Store passwords using reversible encryption** — each Allow | Deny
- **Audit minimum password length compliance** — number

Account Lockout Settings (11+)
- **Lockout threshold**, **Lockout duration (minutes)**, **Reset counter after (minutes)** — number
- **Administrator account lockout** — Allow | Deny

Lock Screen
- **Enforce lock screen provider** — text/select
- **Lock screen slideshow** — Allow | Deny

### Certificates
- **Install managed PFX certificate** — list + Add certificate

### Device Groups step
- Table: Name, Devices (shows device names, e.g. "MO-LT-0892"); checkbox select; "Selected device groups (n)" list; Submit
