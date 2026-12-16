# UEM revamp — 02 · Market research

Public sources only (vendor docs, release notes, G2/Capterra/PeerSpot reviews), 16 Dec 2026.
**(inferred)** = not read on a page this session. Omnissa and Zscaler docs were partly
unreadable (403 / client-rendered), so those rows lean on search extracts.
Kandji now trades as **Iru**.

## 1. Top-level nav compared

| Product | Top-level nav | Organising idea |
|---|---|---|
| Intune | Home · Dashboard · Devices · Apps · Endpoint security · Reports · Users · Groups · Tenant admin · Troubleshooting ([MS Learn](https://learn.microsoft.com/en-us/intune/intune-service/fundamentals/tutorial-walkthrough-endpoint-manager)) | Objects + a separate *security lens*; OS is a sub-nav inside Devices |
| Jamf Pro 11 | Dashboard · Computers / Devices / Users (each: inventory, smart groups, policies, profiles, apps) · Settings ([Jamf](https://www.jamf.com/blog/the-new-jamf-pro11-apple-mdm/)) | Audience first, then object |
| Kandji / Iru | Devices (Views, Prism) · Blueprints · Library · Alerts · Settings (+ Users, Threats, Vulnerabilities — inferred) | Fleet → assignment → reusable library |
| Workspace ONE | Getting Started · Monitor · Devices · Accounts · Resources · Content · Groups & Settings · Freestyle · Omni ([Omnissa](https://docs.omnissa.com/WorkspaceONE-UEM-Console-Basics-VSaaS/MainMenu)) | Legacy feature areas, deep settings tree |
| ManageEngine Endpoint Central | **18 top tabs**, incl. Device Control, App Ctrl, BitLocker, Anti-Ransomware, Endpoint DLP ([ME](https://www.manageengine.com/products/desktop-central/help/server/understanding-web-console.html)) | One tab per module — the "stitched" anti-pattern |
| Hexnode | Dashboard · Manage · Enroll · Policies · Apps · Content · Reports · Admin (+ Incidents) | Verbs + objects; one Incidents tab |
| Scalefusion | DeepDive (Mission Control) · Devices · Groups · Profiles & Policies · App Mgmt · Utilities · **Veltar** ([help](https://help.scalefusion.com/docs/veltar)) | MDM + security add-on as its own branded menu |
| Ivanti | Dashboard · Devices & Users · Apps · Policies & Configs · Admin · Logs | Objects; nav hides what licence/role can't use |
| Purview | Home · Solutions (Core / Risk & Compliance / Data Governance / Data Security) · Settings + 5 recent ([MS Learn](https://learn.microsoft.com/en-us/purview/purview-portal)) | Hub of solutions, each with own left nav |
| Netskope | Dashboard · Incidents · API-enabled Protection · Policies · Skope IT · Analytics ([docs](https://docs.netskope.com/en/about-the-admin-console)) | **DLP is a policy type; every outcome lands in Incidents** |
| Zscaler | Analytics · Administration · Policies · Infrastructure · Logs | Data Protection is a policy family; shared "Common Resources" |

## 2. Table stakes (most leaders have these)

1. Home of counts that click through to filtered lists (Hexnode 17 widgets, Scalefusion Mission Control).
2. An Overview page per module with next-action buttons (Intune Endpoint security: "Deploy preconfigured policy").
3. Device list with column chooser, filters, export and bulk select across pages (Workspace ONE rebuilt this first, "where IT teams begin their daily work").
4. Saved views / saved searches (Jamf Advanced Searches, Kandji Views).
5. Smart (dynamic) + static groups with nesting.
6. **One assignment model** for every policy/app: include, exclude, filters (Intune; Jamf Targets/Limitations/Exclusions).
7. Policy creation: template or catalog → steps → Review (+ simulation for DLP in Purview).
8. Device detail: action header, essentials, tabs (hardware, apps, policies, compliance), action history.
9. Compliance with escalating remediation: notify → mark non-compliant after grace → lock/retire → block access.
10. RBAC with scopes (Intune scope tags, Ivanti Scopes, Purview admin units).
11. Exportable audit log, streamable to SIEM.
12. Global search over objects + pages, recent queries.
13. Notifications in a slide-in panel; What's new; Help.
14. Setup checklist that tracks progress (Workspace ONE, Iru, Scalefusion "Platforms activated").
15. Centralised Settings.

## 3. Differentiators worth proposing
- Multi-admin approval for destructive actions; a unified **Admin tasks** inbox (Intune).
- Security → IT task hand-off (Intune security tasks).
- "Where is this group used?" dependency view (Jamf; a top review complaint).
- Visual conditional assignment (Kandji Assignment Maps).
- Licence/role-aware nav; recently used pages pinned (Purview).
- Event explorer for data events (Netskope Skope IT, Purview Activity explorer).
- Visual consistency as a stated goal (Kandji aligned Blueprints to Devices + Prism).

## 4. How combined products make data security feel native

| Product | Approach | Verdict |
|---|---|---|
| Intune + Purview + Defender | Endpoint security reuses the same devices, groups and assignment; DLP targets "Devices" as a location; one XDR incident queue | Native within portals, split across three |
| Workspace ONE | DLP is an SDK setting deep in settings; risk in a separate product | Bolted on |
| Hexnode | DLP controls are payloads in Policies; one Incidents tab | Fairly native, thin on discovery |
| Scalefusion | Veltar is its own top-level menu | Semi-bolted |
| Endpoint Central | Endpoint DLP etc. each a top tab | Bolted on; reviews call it cluttered |
| Netskope / Zscaler | DLP + CASB as policy types in one Policies area; one Incidents | Native by design: **the model to borrow** |

**The seven moves that make it native:** one policy spine · shared targets (users, groups,
devices) · one incident inbox · cross-links on the shared object (device ↔ findings ↔ cloud
activity) · shared libraries (classifiers, URL/app lists) · one visual system · no product
names in the nav.

## 5. Review complaints to design against
- Overwhelming depth, buried settings (Intune, Jamf, ManageEngine, Workspace ONE).
- "Dated", "click-heavy", "cluttered", "3 menus for navigation" (Jamf, ManageEngine).
- Old and new UI side by side (Intune) → migrate a whole module at a time.
- Duplicating policies to make exceptions (Kandji) → support exclusions.
- Can't see where a group is used (Jamf).
- Laggy portals (Hexnode, Intune).

Full per-product notes with every source link are in the session transcript
(research run 16 Dec 2026); ask Claude to expand any product.
