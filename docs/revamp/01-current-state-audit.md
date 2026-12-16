# UEM revamp — 01 · Current-state audit

Walked read-only on the live console (`miniorange-demo.endpointdefence.com`), 16 Dec 2026.
Nothing was saved or submitted. "Verified" = seen on screen; "(inferred)" = my reading.

## 1. The left navigation today

Three levels of navigation are stacked side by side: the main rail, then a
second rail for some modules (Endpoint DLP, Settings), then tabs inside pages.

| Rail group | Item | What it opens (route) | Children |
|---|---|---|---|
| **Overview** | Dashboard | `/dashboard` | — |
| | Getting Started | `/getting-started` | Tabs: Windows / Android / Apple → Agent / MDM |
| **Device Inventory** | Devices | `/view-devices#windows` | Tabs: Windows / Android / iOS-iPadOS / macOS |
| | Device Groups | | |
| | Onboarding Requests | | |
| **Data Loss Prevention** | Endpoint | `/usb` (second rail) | ~30 items, see below |
| | Email | `/email-policy` | Policies · Quarantine Emails · Upstream MTA |
| | Cloud | `/cloud-applications-policies` | Cloud Application Policies · Cloud Access Policies · Cloud Data Protection · Cloud Data Protection Policies |
| | Data Discovery | `/data-discovery/dashboard` | Dashboard · Findings · Data Sources · Scan Policy · Scan Jobs |
| | DSPM | `/data-discovery/explorer` | Data Explorer · ROT Data |
| | Content Filtering | `/classification-list` | Classification · Sensitive Information Types · File Fingerprints · Exact Data Matching · Dictionaries · Classification Labels |
| **Mobile Device Management** | Android | `/android-policy` | Policies |
| | Apple | `/apple-profile` | Profiles · App Library |
| | Windows | `/agentless-mdm-policy` | Policies · BitLocker Recovery Keys |
| | Unified Controls | `/geo-tracking` | Geo-tracking · Device Branding · Secure Device Messaging · Message Broadcasting · Application Management · Content Management |
| **Patch Management** | Windows App Patch / Windows OS Patch | | |
| **Access & Identity** | User Directory | `/view-users` | Users · User Groups · Authentication Source |
| **Integrations** | SIEM Management | | |
| | Settings | `/settings/smtp` (second rail) | Email & Delivery: SMTP Server · Security & Trust: Certificates, OAuth Apps · External Systems: Storage |

**Endpoint DLP second rail** (platform filter All / Windows / macOS on top):
Information Protection (USB Storage, Websites, Clipboard Policy *beta*, Screenshot Policy,
SMTP & FTP *beta*, Printer Control, Sensitive Print Control *beta*, File Activity Tracking,
File Access – Thick Client, Bluetooth Control) · App Inventory (Software, Executable) ·
App Management (Restrict Executable, Cloud Apps) · Connectivity & Identity (Wi-Fi Control,
Ethernet Control, AD User Sessions, Password Policy) · System Alerts (Notification Alerts) ·
Agent Configuration (Agent Deployment) · System Hardening (Camera Hardware, User Device Events,
Registry Editor, Policy Relaxations).

Top bar: welcome text, global search, a **Reporting** button, avatar.

## 2. What's wrong — findings

### A. Navigation follows the old products, not the admin's work
1. **Product silos as top groups.** "Data Loss Prevention" and "Mobile Device Management"
   are the old product names. An admin who wants to "block USB on Finance laptops" has to
   know it's a DLP thing, not a device thing. *(verified structure; impact inferred)*
2. **Policies are in ~12 places.** Android Policies, Apple Profiles, Windows Policies,
   Geo-tracking policies, ~20 Endpoint DLP policy pages, Email Policies, 3 Cloud policy
   pages, Scan Policy. No single "all policies" view, so nobody can answer
   "what applies to this device?"
3. **Split by OS at the top level** (Android / Apple / Windows), then split by OS again
   inside pages (tabs on Devices, Getting Started, Apple; platform chips in Endpoint DLP).
   OS should be a filter, not a nav branch.
4. **Settings sits under "Integrations"**, and has its own second rail. Patch Management
   only covers Windows. "Unified Controls" is a grab-bag (geo-tracking, branding,
   messaging, app and content management).
5. **Apps are scattered**: Apple App Library, Unified Controls › Application Management,
   Endpoint › App Inventory / App Management / Cloud Apps, Cloud › Cloud Application Policies.
6. **Third-level rail.** The Endpoint rail is ~30 items deep, with group labels
   ("Information Protection", "System Hardening") that don't appear anywhere else.
7. **Two "Dashboards"** (Overview and Data Discovery) and the same naming twice
   ("Cloud Data Protection" and "Cloud Data Protection Policies").

### B. Screens feel empty or bolted on
8. **Dashboard is DLP-only and contradicts itself.** It shows "High Risk Incidents 26.2K",
   but the DLP Incidents chart is flat at 0 and "Top 5 Policies Breached" says
   "Nothing to display". There are no device-health, compliance, patch or enrolment
   widgets, even though 73 devices are enrolled and only 4 are active.
9. **Policy lists are bare.** Android Policies and Apple Profiles show only Name +
   Description + ⋮. No assigned groups, device count, status, platform, last modified
   or owner. Geo-tracking (in the same product) *does* show groups, priority and status.
   That's three different table patterns for the same object.
10. **Device details carry almost no data.** The header shows a literal placeholder
    "User Name", and the first tab is only three buttons (Actions, Remote cast,
    Deprovision). No compliance state, applied policies, DLP incidents, risk score,
    patch status or activity timeline: the screen where MDM and DLP should *meet*
    shows neither.
11. **Devices table changes per OS.** Windows columns: Device Groups, Agent Version,
    Remote Actions, Uninstall Permission. Android: User, Brand, Model, Policy. No shared
    core (owner, compliance, last seen, risk). Duplicate rows show as greyed text plus
    a "Duplicate" pill.
12. **Getting Started is a download page**, not a checklist. No progress, no
    "next step", nothing for DLP, email, cloud or users.
13. **Visual language differs between modules.** Data Discovery (recently redesigned)
    uses KPI cards, coverage bars and status callouts. Older pages use plain tables with
    blue filled buttons. The Settings form is a raw field grid.

### C. Missing enterprise patterns (to confirm against competitors)
14. No org/tenant switcher, RBAC/admin roles, or audit log visible in the nav.
15. No compliance concept (compliant / non-compliant / grace period) on devices.
16. No unified alerts/incidents inbox. Incidents live inside each module.
17. Reporting is a top-bar button, not a section with saved/scheduled reports.
18. Global search exists but scope is unclear (inferred). To test: does it find
    devices, users, policies and incidents?

## 3. What's worth keeping
- Data Discovery overview: the clearest, most "enterprise" screen in the product. It's
  the visual seed for the revamp.
- The Devices approval banner ("1 device is waiting for your approval"), which is good
  next-action guidance.
- Platform support row on Endpoint DLP pages (Windows ✓ macOS ✓): useful, and should
  become a standard pattern.
- Breadth of DLP controls: a real differentiator vs MDM-first rivals. The job is to
  surface it, not hide it three rails deep.
