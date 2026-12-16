# UEM revamp — 04 · Five-phase roadmap (draft)

From today's console (three old products sharing one sidebar) to the proposed one
([03 · plan](03-revamp-plan.md)), in five phases. AI comes in at phases 3 and 4,
once the data and the policy spine it relies on exist.

## How the switch-over works (all phases)

| Stage | What customers see | Lesson behind it |
|---|---|---|
| 1. Internal | The **Proposed / Current** switch (already in the prototype) | Reviewers compare the two side by side |
| 2. Opt-in | "Try the new console" in the top bar; one click back | Intune's mixed old/new UI was its top complaint, so new is opt-in until a module is complete |
| 3. Default | New console by default; "Switch back" for one release | Give admins one release to adjust |
| 4. Retire | Old screens removed, old URLs redirect | No dead ends from bookmarks or docs |

Rule: **move a whole module at a time**, never half a module. Each phase ends with a
review against the journeys J1–J5 from the plan.

---

## Phase 1 · Foundation: shell, nav, Home *(now → ~6 Jan)*
**Goal:** the console looks and reads like one product.
- New nav grouped by job; OS becomes a filter; Settings pinned at the bottom. *(prototype built)*
- Home: posture cards, Needs attention, Setup checklist, Recent activity. *(prototype built)*
- Device detail redesign: compliance and its reasons, applied policies, incidents, patches, timeline.
- One page pattern for every module: **Overview → List → Detail**; shared empty states.
- Global search box in the header (devices, users, policies, pages).

**Engineering ask:** front-end only. Routes move; no back-end change.
**Exit check:** an admin finds "block USB for Finance" in under 3 clicks without knowing it was "DLP".

## Phase 2 · One spine: policies, incidents, groups *(~Jan–Feb)*
**Goal:** MDM, DLP and CASB stop being separate *inside* the screens too.
- **All policies**: one list with type, OS and status filters. Starts as a *view* over
  today's policy engines, linking into their existing editors.
- One assignment step for every policy: include and exclude groups, users and devices.
- **Incidents inbox**: device compliance, DLP, email and cloud events in one list, with one detail layout.
- Smart (dynamic) groups and a "where is this group used?" view.
- Devices list: one set of columns for all platforms (owner, health, last check-in, risk).

**Engineering ask:** read APIs that list policies and incidents across modules.
**Exit check:** journeys J2 (USB policy) and J4 (triage an incident) work end to end.

## Phase 3 · Depth + AI that *helps* *(~Mar–Apr)*
**Goal:** fill the remaining modules; AI reads and explains, but never changes anything.
- Cloud apps workspace (discovered, connected, access rules) and People (users, groups, directory).
- Reports with saved and scheduled reports; **audit log**; admin roles with scopes.
- Module overview pages with next-action buttons (Data's overview is the template).
- **AI, read-only** (see the use-case table, phase 3 rows): ask in plain words, explain,
  summarise. Every answer links to the records it used.

**Engineering ask:** RBAC model, report scheduler, a model gateway with tenant data isolation.
**Exit check:** J5 (show posture to an auditor) works; AI answers cite their sources.

## Phase 4 · AI that *does* *(~May–Jun)*
**Goal:** AI drafts and runs tasks, always behind review and approval.
- Create policies, classifiers and reports from a description → a draft opens in the
  normal stepper → admin reviews → saves. Nothing applies without the review step.
- Suggested fixes on incidents and non-compliant devices, applied in one click with an audit entry.
- Bulk actions from a sentence ("lock all Finance laptops not seen for 30 days") → preview of
  affected devices → confirm.
- Second-admin approval for destructive actions (wipe, retire, delete policy), AI-started or not.

**Engineering ask:** action APIs with dry-run/preview, approval workflow, full audit trail.
**Exit check:** every AI-started change has a preview, a named approver and an audit entry.

## Phase 5 · Automation and scale *(~H2)*
**Goal:** the console runs routine work on its own and scales to large and multi-tenant customers.
- Workflows / playbooks: "when X, do Y", with AI suggesting new ones from repeated manual work.
- Multi-tenant org switcher; Home cards each admin can arrange; nav that shows only what
  the licence and role allow.
- Retire the old console: switch removed, old URLs redirect.

**Exit check:** old screens fully removed; no open "Soon" items in the nav.

---

## AI use cases

Grouped by what the admin is trying to do. "Phase" is when it can ship safely.

| # | Job | Use case | Who | Phase | Guardrail |
|---|---|---|---|---|---|
| 1 | Find | **Ask in plain words**: "Which Finance Macs aren't encrypted?" → a filtered device list, saveable as a view | Ravi | 3 | Returns the same list the filters would; shows the filters it used |
| 2 | Understand | **Why is this device non-compliant?** A one-paragraph explanation on device detail, with links to each failing rule | Ravi | 3 | Read-only; cites rules |
| 3 | Understand | **Incident summary**: who, what file, which policy, and similar recent events | Meera | 3 | Redacts matched values (existing rule) |
| 4 | Understand | **Explain this policy**: what it does, who it applies to, and what overlaps or conflicts with it | Ravi | 3 | Read-only |
| 5 | Report | **Posture brief** for management, written from Home and Reports, exportable | Arjun | 3 | Draft only; numbers link back |
| 6 | Create | **Policy from a description**: "Block USB storage on Finance laptops, allow company drives" → draft in the stepper | Ravi | 4 | Opens as a draft; normal review and save |
| 7 | Create | **Classifier from samples**: upload example files → suggested patterns and keywords, with a test run against past findings | Meera | 4 | Shows matches before saving |
| 8 | Act | **Suggested fix** on a non-compliant device or an incident (enable encryption, quarantine a file, revoke a share) | Ravi, Meera | 4 | Preview + audit stamp; destructive actions need a second admin |
| 9 | Act | **Bulk action from a sentence** with a preview of affected devices | Ravi | 4 | Dry run first; approval above a size limit |
| 10 | Act | **Cloud app review**: risk summary of newly discovered apps, with a suggested sanction or block | Meera | 4 | Admin decides each app |
| 11 | Automate | **Suggest a playbook** from repeated manual actions ("you quarantined 12 public files this month") | Ravi, Meera | 5 | Suggested off; admin turns it on |
| 12 | Automate | **Noise reduction**: group duplicate incidents and suggest rule tuning for frequent false positives | Meera | 5 | Changes go through #6's review |

**Market context:** Workspace ONE has **Omni**, Hexnode has **Genie**, and Intune has Copilot
([02 · research](02-market-research.md) §3). Having an assistant isn't a differentiator any more.
**Trust is**: drafts, previews, citations and audit trails on everything.

**Wording to settle:** the IDP prototype's copy rules ban the words "AI" and "assistant" in
the UI. Decide whether UEM follows that (feature names like "Explain", "Draft a policy",
"Suggested fix") or names the assistant.
